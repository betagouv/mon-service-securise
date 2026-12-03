import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'fs';

type VerificationAxe = {
  message: string;
};

type NoeudAxe = {
  html: string;
  failureSummary?: string;
  any: VerificationAxe[];
  all: VerificationAxe[];
  none: VerificationAxe[];
};

type ResultatAxe = {
  id: string;
  description: string;
  help: string;
  helpUrl: string;
  impact: string;
  nodes: NoeudAxe[];
};

type EntreeViolations = {
  url: string;
  violations: ResultatAxe[];
  incomplete: ResultatAxe[];
};

type NoeudConcerne = {
  html: string;
  raisons: string[];
};

type OccurrenceParPage = {
  url: string;
  noeuds: NoeudConcerne[];
};

type ResultatAgrege = {
  id: string;
  description: string;
  help: string;
  helpUrl: string;
  impact: string;
  occurrences: OccurrenceParPage[];
};

const ORDRE_IMPACT: Record<string, number> = {
  critical: 0,
  serious: 1,
  moderate: 2,
  minor: 3,
};

const EMOJI_IMPACT: Record<string, string> = {
  critical: '🔴',
  serious: '🟠',
  moderate: '🟡',
  minor: '🔵',
};

const LIBELLE_IMPACT: Record<string, string> = {
  critical: 'critique',
  serious: 'sérieux',
  moderate: 'modéré',
  minor: 'mineur',
};

const lireViolations = (fichier: string): EntreeViolations[] => {
  if (!existsSync(fichier)) return [];
  return readFileSync(fichier, 'utf-8')
    .split('\n')
    .filter(Boolean)
    .map((ligne) => JSON.parse(ligne) as EntreeViolations);
};

const raisonsDuNoeud = ({ any, all, none }: NoeudAxe): string[] => [
  ...new Set([...any, ...all, ...none].map(({ message }) => message)),
];

const agreger = (
  entrees: EntreeViolations[],
  resultatsDeLEntree: (entree: EntreeViolations) => ResultatAxe[]
): ResultatAgrege[] => {
  const parId = new Map<string, ResultatAgrege>();
  // eslint-disable-next-line no-restricted-syntax
  for (const entree of entrees) {
    // eslint-disable-next-line no-restricted-syntax
    for (const v of resultatsDeLEntree(entree)) {
      if (!parId.has(v.id)) {
        parId.set(v.id, {
          id: v.id,
          description: v.description,
          help: v.help,
          helpUrl: v.helpUrl,
          impact: v.impact,
          occurrences: [],
        });
      }
      parId.get(v.id)!.occurrences.push({
        url: entree.url,
        noeuds: v.nodes.map((n) => ({
          html: n.html,
          raisons: raisonsDuNoeud(n),
        })),
      });
    }
  }
  return [...parId.values()].sort(
    (a, b) => (ORDRE_IMPACT[a.impact] ?? 99) - (ORDRE_IMPACT[b.impact] ?? 99)
  );
};

const blocHtml = (html: string) => `  \`\`\`html\n  ${html}\n  \`\`\``;

const blocHtmlAvecRaisons = ({ html, raisons }: NoeudConcerne) =>
  `${blocHtml(html)}\n${raisons.map((raison) => `  - ${raison}`).join('\n')}`;

const sectionsParRegle = (
  resultats: ResultatAgrege[],
  formateNoeud: (noeud: NoeudConcerne) => string
) =>
  resultats
    .map((v) => {
      const emoji = EMOJI_IMPACT[v.impact] ?? '';
      const pages = v.occurrences
        .map(
          ({ url, noeuds }) =>
            `- \`${url}\`\n${noeuds.map(formateNoeud).join('\n')}`
        )
        .join('\n');

      return `### ${emoji} \`${v.id}\` — ${v.help}

> ${v.description}

[Documentation](${v.helpUrl})

**Pages concernées (${v.occurrences.length}) :**

${pages}`;
    })
    .join('\n\n---\n\n');

const nombreDeNoeuds = (resultats: ResultatAgrege[]) =>
  resultats
    .flatMap(({ occurrences }) => occurrences)
    .reduce((total, { noeuds }) => total + noeuds.length, 0);

const genererMarkdown = (
  violations: ResultatAgrege[],
  aVerifier: ResultatAgrege[],
  date: string
): string => {
  const compteParImpact = violations.reduce<Record<string, number>>(
    (acc, v) => {
      // eslint-disable-next-line no-param-reassign
      acc[v.impact] = (acc[v.impact] ?? 0) + 1;
      // eslint-disable-next-line no-param-reassign
      acc[`${v.impact}-pages`] =
        (acc[`${v.impact}-pages`] ?? 0) + v.occurrences.length;
      // eslint-disable-next-line no-param-reassign
      acc[`${v.impact}-nodes`] =
        (acc[`${v.impact}-nodes`] ?? 0) +
        v.occurrences.map((n) => n.noeuds.length).reduce((a, b) => a + b, 0);
      return acc;
    },
    {}
  );

  const lignesSommaire = Object.entries(ORDRE_IMPACT)
    .filter(([impact]) => compteParImpact[impact])
    .map(([impact]) => {
      const emoji = EMOJI_IMPACT[impact] ?? '';
      const libelle = LIBELLE_IMPACT[impact] ?? impact;
      return `| ${emoji} ${libelle} | ${compteParImpact[impact]} | ${compteParImpact[`${impact}-pages`]} | ${compteParImpact[`${impact}-nodes`]} |`;
    });

  const sommaire =
    lignesSommaire.length > 0
      ? `| Sévérité | Nombre de règles non respectées | Nombre de pages impactées | Nombre de nœuds concernés |\n|--------|--------|--------|--------|\n${lignesSommaire.join('\n')}`
      : 'Aucune violation. ✅';

  const sections = sectionsParRegle(violations, ({ html }) => blocHtml(html));

  const messageVide =
    violations.length === 0 ? '\nAucune violation détectée. ✅\n' : '';

  const resumeAVerifier =
    aVerifier.length > 0
      ? `🔍 ${aVerifier.length} règle(s) qu'axe n'a pas pu trancher, sur ${nombreDeNoeuds(aVerifier)} nœud(s) : à vérifier manuellement.`
      : 'Aucun point à vérifier manuellement.';

  return `# Rapport d'accessibilité — MonServiceSécurisé

Généré le ${date}

## Résumé

${sommaire}
${messageVide}
${resumeAVerifier}

${
  violations.length > 0
    ? `## Violations

${sections}

`
    : ''
}${
    aVerifier.length > 0
      ? `## À vérifier manuellement

Pour ces nœuds, axe n'a pas pu conclure automatiquement (résultats \`incomplete\`). Ce ne sont pas forcément des erreurs.

${sectionsParRegle(aVerifier, blocHtmlAvecRaisons)}
`
      : ''
  }`;
};

export default async () => {
  const fichierViolations = 'test_accessibilite/rapport/violations.jsonl';
  const dossier = 'test_accessibilite/rapport';
  const fichierRapport = `${dossier}/rapport-accessibilite.md`;

  const entrees = lireViolations(fichierViolations);
  const violations = agreger(entrees, (entree) => entree.violations);
  const aVerifier = agreger(entrees, (entree) => entree.incomplete);
  const date = new Date().toLocaleString('fr-FR', {
    dateStyle: 'long',
    timeStyle: 'short',
  });

  mkdirSync(dossier, { recursive: true });
  writeFileSync(fichierRapport, genererMarkdown(violations, aVerifier, date));
};
