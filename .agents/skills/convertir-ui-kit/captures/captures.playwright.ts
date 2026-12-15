/* eslint-disable no-restricted-syntax, no-await-in-loop */
import { test, Page, Browser } from '@playwright/test';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

type Selecteur = string | { avant: string; apres: string };

type PageACapturer = {
  nom: string;
  url: string;
  connecteEnTantQue?: string;
  script?: string;
  clics?: string[];
  selecteur?: Selecteur;
};

type Scenario = { lot: string; pages: PageACapturer[] };

type Phase = 'avant' | 'apres';

const VIEWPORTS = [
  { nom: 'mobile', width: 375, height: 812 },
  { nom: 'tablette', width: 768, height: 1024 },
  { nom: 'desktop', width: 1440, height: 900 },
];

const racineDuDepot = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../..'
);
const cheminScenario = process.env.CAPTURES_SCENARIO;
const phase = process.env.CAPTURES_PHASE as Phase;

if (!cheminScenario || !['avant', 'apres'].includes(phase)) {
  throw new Error(
    'Renseigner CAPTURES_SCENARIO=<chemin du scénario JSON> et CAPTURES_PHASE=avant|apres'
  );
}

const scenario: Scenario = JSON.parse(
  readFileSync(resolve(racineDuDepot, cheminScenario), 'utf-8')
);
const pagesDemandees = process.env.CAPTURES_PAGES?.split(',');
const pagesACapturer = pagesDemandees
  ? scenario.pages.filter(({ nom }) => pagesDemandees.includes(nom))
  : scenario.pages;
const dossierLot = resolve(
  racineDuDepot,
  'test_accessibilite/screenshots/ui-kit',
  scenario.lot
);
const dossierPhase = (p: Phase | 'diff') => resolve(dossierLot, p);

const selecteurDeLaPhase = (selecteur: Selecteur) =>
  typeof selecteur === 'string'
    ? selecteur
    : selecteur[phase === 'avant' ? 'avant' : 'apres'];

const connecte = async (page: Page, email: string, url: string) => {
  await page.goto('/connexion');
  await page.context().addCookies([
    {
      name: 'AgentConnectInfo',
      domain: 'localhost',
      path: '/',
      value: `j:${JSON.stringify({
        state: 'FAKE_STATE',
        nonce: 'FAKE_NONCE',
        urlRedirection: url.replaceAll('/', '%2F'),
      })}`,
      expires: Math.floor(Date.now() / 1000) + 5 * 60_000,
      httpOnly: true,
      sameSite: 'None',
      secure: true,
    },
  ]);
  await page.goto(`/oidc/apres-authentification?email=${email}`);
  await page.waitForLoadState('networkidle');
};

const attendsRenduStable = async (page: Page) => {
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== 'running')
  );
  await page.waitForFunction(
    () =>
      !('jQuery' in window) ||
      (window as unknown as { jQuery: (s: string) => unknown[] }).jQuery(
        ':animated'
      ).length === 0
  );
};

const ignoreVisiteGuideeSiPresente = async (page: Page) => {
  const boutonIgnorer = page
    .getByText('Ignorer la visite guidée')
    .filter({ visible: true })
    .first();
  if (await boutonIgnorer.isVisible()) {
    await boutonIgnorer.click();
    await attendsRenduStable(page);
  }
};

const capturePage = async (page: Page, cible: PageACapturer) => {
  mkdirSync(dossierPhase(phase), { recursive: true });

  if (cible.connecteEnTantQue)
    await connecte(page, cible.connecteEnTantQue, cible.url);
  else await page.goto(cible.url);

  for (const viewport of VIEWPORTS) {
    await page.setViewportSize(viewport);
    await page.evaluate(() => localStorage.clear());
    await page.goto(cible.url);
    await attendsRenduStable(page);
    await ignoreVisiteGuideeSiPresente(page);
    if (cible.script) {
      await page.evaluate(cible.script);
      await attendsRenduStable(page);
    }
    for (const selecteurClic of cible.clics ?? []) {
      await page.locator(selecteurClic).first().click();
      await attendsRenduStable(page);
    }

    const prefixe = `${cible.nom}-${viewport.nom}`;
    await page.screenshot({
      path: resolve(dossierPhase(phase), `${prefixe}-page.png`),
      fullPage: true,
    });

    if (cible.selecteur) {
      const elements = page.locator(selecteurDeLaPhase(cible.selecteur));
      const nombre = await elements.count();
      let numeroCapture = 0;
      for (let i = 0; i < nombre; i += 1) {
        const element = elements.nth(i);
        const estDansLeDocument = await element.evaluate(
          (noeud) => noeud.getRootNode() === document
        );
        if (estDansLeDocument && (await element.isVisible())) {
          await element.screenshot({
            path: resolve(
              dossierPhase(phase),
              `${prefixe}-element${numeroCapture}.png`
            ),
          });
          numeroCapture += 1;
        }
      }
    }
  }
};

type ResultatComparaison = {
  fichier: string;
  avant?: string;
  apres?: string;
  diff?: string;
  pourcentage?: number;
  tailleDifferente?: boolean;
  tropGrande?: boolean;
};

const compareDansLeNavigateur = async (
  page: Page,
  avant: string,
  apres: string
) =>
  page.evaluate(
    async ({ imageAvant, imageApres }) => {
      const charge = (src: string) =>
        new Promise<HTMLImageElement>((ok) => {
          const image = new Image();
          image.onload = () => ok(image);
          image.src = src;
        });
      const [a, b] = await Promise.all([
        charge(imageAvant),
        charge(imageApres),
      ]);
      const largeur = Math.max(a.width, b.width);
      const hauteur = Math.max(a.height, b.height);
      const HAUTEUR_MAX_CANVAS = 32_767;
      if (hauteur > HAUTEUR_MAX_CANVAS)
        return { tropGrande: true, tailleDifferente: false, image: '' };
      const pixels = (image: HTMLImageElement) => {
        const canvas = new OffscreenCanvas(largeur, hauteur);
        const contexte = canvas.getContext('2d')!;
        contexte.fillStyle = '#ff00ff';
        contexte.fillRect(0, 0, largeur, hauteur);
        contexte.drawImage(image, 0, 0);
        return contexte.getImageData(0, 0, largeur, hauteur).data;
      };
      const pa = pixels(a);
      const pb = pixels(b);
      const sortie = document.createElement('canvas');
      sortie.width = largeur;
      sortie.height = hauteur;
      const ctx = sortie.getContext('2d')!;
      const diff = ctx.createImageData(largeur, hauteur);
      let differents = 0;
      for (let i = 0; i < pa.length; i += 4) {
        const ecart =
          Math.abs(pa[i] - pb[i]) +
          Math.abs(pa[i + 1] - pb[i + 1]) +
          Math.abs(pa[i + 2] - pb[i + 2]);
        if (ecart > 30) {
          differents += 1;
          diff.data.set([255, 0, 0, 255], i);
        } else {
          const gris = (pa[i] + pa[i + 1] + pa[i + 2]) / 3;
          diff.data.set([gris, gris, gris, 60], i);
        }
      }
      ctx.putImageData(diff, 0, 0);
      return {
        tropGrande: false,
        pourcentage: (differents / (largeur * hauteur)) * 100,
        tailleDifferente: a.width !== b.width || a.height !== b.height,
        image: sortie.toDataURL('image/png'),
      };
    },
    {
      imageAvant: `data:image/png;base64,${readFileSync(avant).toString('base64')}`,
      imageApres: `data:image/png;base64,${readFileSync(apres).toString('base64')}`,
    }
  );

const lien = (chemin?: string) => (chemin ? pathToFileURL(chemin).href : '');

const titreComparaison = (r: ResultatComparaison) => {
  if (r.tropGrande)
    return 'trop haute pour le diff (> 32 767 px) : comparer à l’œil';
  if (r.pourcentage === undefined) return 'capture manquante';
  return `${r.pourcentage.toFixed(2)} % de pixels différents${r.tailleDifferente ? ' (taille différente)' : ''}`;
};

const ecrisRapportHtml = (resultats: ResultatComparaison[]) => {
  const ligne = (r: ResultatComparaison) => `
    <section>
      <h2>${r.fichier} — ${titreComparaison(r)}</h2>
      <div class="grille">
        ${['avant', 'apres', 'diff']
          .map((p) => {
            const chemin = r[p as 'avant' | 'apres' | 'diff'];
            return `<figure><figcaption>${p}</figcaption>${
              chemin
                ? `<a href="${lien(chemin)}"><img src="${lien(chemin)}"></a>`
                : '—'
            }</figure>`;
          })
          .join('')}
      </div>
    </section>`;
  const chemin = resolve(dossierLot, 'rapport.html');
  writeFileSync(
    chemin,
    `<!doctype html><meta charset="utf-8"><title>Captures ${scenario.lot}</title>
<style>body{font-family:sans-serif;margin:16px}section{border-top:1px solid #ccc;padding:8px 0}
.grille{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}img{max-width:100%;border:1px solid #ddd}
h2{font-size:14px}</style><h1>Lot ${scenario.lot}</h1>${resultats.map(ligne).join('')}`
  );
  return chemin;
};

const compareAvantApres = async (browser: Browser) => {
  mkdirSync(dossierPhase('diff'), { recursive: true });
  const fichiers = new Set([
    ...(existsSync(dossierPhase('avant'))
      ? readdirSync(dossierPhase('avant'))
      : []),
    ...readdirSync(dossierPhase('apres')),
  ]);
  const page = await browser.newPage();
  const resultats: ResultatComparaison[] = [];
  for (const fichier of [...fichiers].sort()) {
    const avant = resolve(dossierPhase('avant'), fichier);
    const apres = resolve(dossierPhase('apres'), fichier);
    const resultat: ResultatComparaison = {
      fichier,
      avant: existsSync(avant) ? avant : undefined,
      apres: existsSync(apres) ? apres : undefined,
    };
    if (resultat.avant && resultat.apres) {
      const { pourcentage, tailleDifferente, tropGrande, image } =
        await compareDansLeNavigateur(page, avant, apres);
      if (tropGrande) {
        resultat.tropGrande = true;
      } else {
        const diff = resolve(dossierPhase('diff'), fichier);
        writeFileSync(diff, Buffer.from(image.split(',')[1], 'base64'));
        Object.assign(resultat, { pourcentage, tailleDifferente, diff });
      }
    }
    resultats.push(resultat);
  }
  await page.close();

  const rapport = ecrisRapportHtml(resultats);
  const statutComparaison = ({
    pourcentage,
    tailleDifferente,
    tropGrande,
  }: ResultatComparaison) => {
    if (tropGrande) return '⚠️  trop haute pour le diff';
    if (pourcentage === undefined) return '⚠️  manquante';
    if (pourcentage === 0) return '✅ identique';
    return `🔶 ${pourcentage.toFixed(2)} %${tailleDifferente ? ' (taille ≠)' : ''}`;
  };
  const resume = resultats
    .map((r) => {
      const statut = statutComparaison(r);
      return `${statut.padEnd(26)} ${basename(r.fichier)}\n    avant : ${lien(r.avant)}\n    après : ${lien(r.apres)}\n    diff  : ${lien(r.diff)}`;
    })
    .join('\n');
  // eslint-disable-next-line no-console
  console.log(
    `\n=== Comparaison ${scenario.lot} ===\n${resume}\n\nRapport : ${lien(rapport)}\n`
  );
};

test.describe.configure({ mode: 'serial' });

const effaceCapturesPrecedentes = (dossier: string) => {
  if (!existsSync(dossier)) return;
  readdirSync(dossier)
    .filter((fichier) =>
      pagesACapturer.some(({ nom }) => fichier.startsWith(`${nom}-`))
    )
    .forEach((fichier) => rmSync(resolve(dossier, fichier)));
};

test.beforeAll(() => {
  effaceCapturesPrecedentes(dossierPhase(phase));
  if (phase === 'apres') effaceCapturesPrecedentes(dossierPhase('diff'));
});

for (const cible of pagesACapturer) {
  test(`[${phase}] ${cible.nom}`, async ({ page }) => {
    await capturePage(page, cible);
  });
}

if (phase === 'apres') {
  test('Comparaison avant / après', async ({ browser }) => {
    await compareAvantApres(browser);
  });
}
