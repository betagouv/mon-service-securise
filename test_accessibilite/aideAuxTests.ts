import { Page } from '@playwright/test';
import { TokenMSSPourCreationUtilisateur } from '../src/utilisateur/tokenMSSPourCreationUtilisateur.js';
import { adaptateurJWT } from '../src/adaptateurs/adaptateurJWT.js';
import * as adaptateurEnvironnement from '../src/adaptateurs/adaptateurEnvironnement.js';
import { donneesTestsAccessibilite } from './donneesTestAccessibilite.js';

export const navigueSurPageConnectee = async (
  urlPage: string,
  page: Page,
  emailConnexion: string = donneesTestsAccessibilite.utilisateurLambda.email
) => {
  // Déconnecte l'utilisateur courant, pour éviter les conflits entre les exécutions.
  await page.goto('/connexion');

  const redirect = urlPage.replaceAll('/', '%2F');

  await page.context().addCookies([
    {
      name: 'AgentConnectInfo',
      domain: 'localhost',
      path: '/',
      value: `j:${JSON.stringify({
        state: 'FAKE_STATE',
        nonce: 'FAKE_NONCE',
        urlRedirection: redirect,
      })}`,
      expires: Math.floor(Date.now() / 1000) + 5 * 60_000,
      httpOnly: true,
      sameSite: 'None',
      secure: true,
    },
  ]);

  await page.goto(`/oidc/apres-authentification?email=${emailConnexion!}`);
  await page.waitForURL(urlPage, { waitUntil: 'networkidle' });
};

export const fermeModaleNouveauReferentielSiPresente = async (page: Page) => {
  const popinNouveauReferentielEstVisible = await page
    .locator(':text("Mise en place d’un nouveau référentiel de mesures")')
    .isVisible();
  if (popinNouveauReferentielEstVisible) {
    await page.click('text=Suivant');
    await page.click('text=Suivant');
    await page.click('text=J’ai compris 👍');
  }
};

export const fermeModaleVisiteGuideeSiPresente = async (page: Page) => {
  const popinVisiteGuideeeEstVisible = await page
    .locator(':text("Ignorer la visite guidée")')
    .isVisible();
  if (popinVisiteGuideeeEstVisible)
    await page.click('text=Ignorer la visite guidée');
};

export const navigueSurTableauDeBordAvecConnexion = async (page: Page) => {
  await navigueSurPageConnectee('/tableauDeBord', page);
  await fermeModaleNouveauReferentielSiPresente(page);
  await fermeModaleVisiteGuideeSiPresente(page);
};

export const navigueSurTableauDeBordSansConnexion = async (page: Page) => {
  await page.goto('/tableauDeBord');
  await fermeModaleNouveauReferentielSiPresente(page);
  await fermeModaleVisiteGuideeSiPresente(page);
};

export const genereTokenPourCreationCompte = () =>
  new TokenMSSPourCreationUtilisateur(
    adaptateurJWT({ adaptateurEnvironnement })
  ).cree({
    nom: 'John',
    prenom: 'Doe',
    email: 'compte-a-creer@mss.fr',
    organisation: {
      departement: '75',
      siret: '13000766900018',
      nom: 'ANSSI',
    },
  });

export const clicSurBouton = async (labelBouton: string, page: Page) => {
  await page.getByRole('button', { name: labelBouton }).first().click();
};

export const remplirChamp = async (
  idInput: string,
  valeur: string,
  page: Page
) => {
  await page.locator(`input#${idInput}`).click();
  await page.keyboard.type(valeur);
  await page.keyboard.press('Tab');
};
