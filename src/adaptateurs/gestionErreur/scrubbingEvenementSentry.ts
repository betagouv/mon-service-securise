const VALEUR_FILTREE = '[Filtré]';

const CLES_SENSIBLES = [
  'nomService',
  'nom',
  'siret',
  'pointContact',
  'authorization',
  'cookie',
];

const JETON_BEARER = /Bearer\s+\S+/g;

const PAIRE_JSON_SENSIBLE = new RegExp(
  `"(${CLES_SENSIBLES.join('|')})"\\s*:\\s*"(?:[^"\\\\]|\\\\.)*?("|(?=\\.\\.\\.$))`,
  'gi'
);

const estUneCleSensible = (cle: string) =>
  CLES_SENSIBLES.some(
    (sensible) => sensible.toLowerCase() === cle.toLowerCase()
  );

const estUnObjet = (valeur: unknown): valeur is Record<string, unknown> =>
  typeof valeur === 'object' && valeur !== null;

const parseJsonStructure = (chaine: string): unknown => {
  try {
    const resultat: unknown = JSON.parse(chaine);
    return estUnObjet(resultat) ? resultat : undefined;
  } catch {
    return undefined;
  }
};

const scrubDonnee = (donnee: unknown): unknown => {
  if (Array.isArray(donnee)) return donnee.map(scrubDonnee);
  if (estUnObjet(donnee))
    return Object.fromEntries(
      Object.entries(donnee).map(([cle, valeur]) => [
        cle,
        estUneCleSensible(cle) ? VALEUR_FILTREE : scrubDonnee(valeur),
      ])
    );
  if (typeof donnee === 'string') {
    const structureJson = parseJsonStructure(donnee);
    const estUnJSONStringifie = structureJson !== undefined;
    if (estUnJSONStringifie) return JSON.stringify(scrubDonnee(structureJson));

    return donnee
      .replace(PAIRE_JSON_SENSIBLE, `"$1":"${VALEUR_FILTREE}$2`)
      .replace(JETON_BEARER, `Bearer ${VALEUR_FILTREE}`);
  }
  return donnee;
};

const scrubEvenementSentry = <T extends object>(evenement: T): T =>
  scrubDonnee(evenement) as T;

export { scrubEvenementSentry };
