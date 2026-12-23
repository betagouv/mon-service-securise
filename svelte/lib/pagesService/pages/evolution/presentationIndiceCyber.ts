import type { TableauDeDonnees } from '../../../ui/graphiques/CarteDonnees.svelte';
import type { IndiceCyberMensuel, Tendance } from './evolution.types';

export const LIBELLE_INDICE_PERSONNALISE = 'Indice cyber personnalisé';
export const LIBELLE_INDICE_ANSSI = 'Indice cyber ANSSI';

type PresentationIndiceCyber = {
  mois: string[];
  indicesPersonnalises: number[];
  indicesAnssi: number[];
  tableau: TableauDeDonnees;
  periode: string;
  tendance: Tendance | undefined;
};

export const arrondis = (indice: number) => Number(indice.toFixed(1));

const UNE_DECIMALE = { minimumFractionDigits: 1, maximumFractionDigits: 1 };
export const formateIndice = Intl.NumberFormat('fr-FR', UNE_DECIMALE).format;
const formateEcart = Intl.NumberFormat('fr-FR', {
  ...UNE_DECIMALE,
  signDisplay: 'exceptZero',
}).format;

const formateMois = (anneeEtMois: string) => {
  const [annee, mois] = anneeEtMois.split('-');
  return `${mois}/${annee}`;
};

const periodeDe = (mois: string[]) =>
  mois.length > 1 ? `de ${mois[0]} à ${mois.at(-1)}` : `en ${mois[0]}`;

const tendanceDe = (indices: number[]): Tendance | undefined => {
  if (indices.length < 2) return undefined;

  const ecart = arrondis(indices.at(-1)! - indices.at(-2)!);
  const sens = ecart > 0 ? 'hausse' : ecart < 0 ? 'baisse' : 'stable';
  return { sens, ecart: formateEcart(ecart) };
};

export const presenteEvolutionIndiceCyber = (
  evolution: IndiceCyberMensuel[]
): PresentationIndiceCyber => {
  const mois = evolution.map((e) => formateMois(e.mois));
  const indicesPersonnalises = evolution.map((e) =>
    arrondis(e.indiceCyberPersonnalise)
  );
  const indicesAnssi = evolution.map((e) => arrondis(e.indiceCyber));

  return {
    mois,
    indicesPersonnalises,
    indicesAnssi,
    tableau: {
      colonnes: ['Mois', LIBELLE_INDICE_PERSONNALISE, LIBELLE_INDICE_ANSSI],
      lignes: mois.map((m, index) => [
        m,
        formateIndice(indicesPersonnalises[index]),
        formateIndice(indicesAnssi[index]),
      ]),
    },
    periode: periodeDe(mois),
    tendance: tendanceDe(indicesPersonnalises),
  };
};
