import type { FormulaireInscription } from './inscription.d';

type ChampsEtape2 = Pick<
  FormulaireInscription,
  'siretEntite' | 'telephone' | 'postes' | 'estimationNombreServices'
>;

export const modeleTelephone = '^0\\d{9}$';

const telephoneValide = (telephone: string) =>
  new RegExp(modeleTelephone).test(telephone ?? '');

export type ChampEtape2 =
  'organisation' | 'telephone' | 'domaineSpecialite' | 'nombreServices';

export const champsEnErreurEtape2 = (
  formulaire: ChampsEtape2
): ChampEtape2[] => {
  const champsEnErreur: ChampEtape2[] = [];
  if (!formulaire.siretEntite) champsEnErreur.push('organisation');
  if (!telephoneValide(formulaire.telephone)) champsEnErreur.push('telephone');
  if (formulaire.postes.length === 0) champsEnErreur.push('domaineSpecialite');
  if (formulaire.estimationNombreServices === null)
    champsEnErreur.push('nombreServices');
  return champsEnErreur;
};

export type ChampEtape3 = 'cgu';

export const champsEnErreurEtape3 = (
  formulaire: Pick<FormulaireInscription, 'cguAcceptees'>
): ChampEtape3[] => (formulaire.cguAcceptees ? [] : ['cgu']);

const libellesChamps: Record<ChampEtape2 | ChampEtape3, string> = {
  organisation: 'Nom ou SIRET de votre organisation',
  telephone: 'Téléphone',
  domaineSpecialite: 'Domaine de spécialité',
  nombreServices: 'Nombre de services publics numériques à sécuriser',
  cgu: "Conditions générales d'utilisation",
};

export const messageRecapitulatifErreurs = (
  champsEnErreur: (ChampEtape2 | ChampEtape3)[]
) => {
  if (champsEnErreur.length === 0) return '';
  const libelles = champsEnErreur.map((champ) => libellesChamps[champ]);
  const nombreErreurs =
    libelles.length === 1 ? '1 erreur' : `${libelles.length} erreurs`;
  return `Le formulaire contient ${nombreErreurs} : ${libelles.join(', ')}.`;
};
