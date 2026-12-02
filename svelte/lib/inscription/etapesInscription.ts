import type { FormulaireInscription } from './inscription.d';

type ChampsEtape2 = Pick<
  FormulaireInscription,
  'siretEntite' | 'telephone' | 'postes' | 'estimationNombreServices'
>;

export const modeleTelephone = '^0\\d{9}$';

const telephoneValide = (telephone: string) =>
  new RegExp(modeleTelephone).test(telephone ?? '');

export const etape2EstComplete = (formulaire: ChampsEtape2) =>
  Boolean(formulaire.siretEntite) &&
  telephoneValide(formulaire.telephone) &&
  formulaire.postes.length > 0 &&
  formulaire.estimationNombreServices !== null;

export const etape3EstComplete = (
  formulaire: Pick<FormulaireInscription, 'cguAcceptees'>
) => formulaire.cguAcceptees;
