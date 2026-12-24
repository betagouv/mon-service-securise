import type { TableauDeDonnees } from '../../../ui/graphiques/CarteDonnees.svelte';
import { formateDateCourte } from '../../../ui/formatDate';
import type {
  StatutOuADefinir,
  StatutsDates,
  Tendance,
} from './evolution.types';
import { sensDe } from './tendance';

export const STATUTS: StatutOuADefinir[] = [
  'fait',
  'enCours',
  'aLancer',
  'nonFait',
  'sansStatut',
];

type Statuts = StatutsDates['statuts'];

type Anneau = { titre: string; valeurs: number[] };

type PresentationStatuts = {
  anneaux: Anneau[];
  description: string;
  tableau: TableauDeDonnees;
  tendance: Tendance | undefined;
};

const total = (statuts: Statuts) =>
  STATUTS.reduce((somme, id) => somme + statuts[id], 0);

const pourcentage = (nombre: number, statuts: Statuts) =>
  Math.round((nombre / (total(statuts) || 1)) * 100);

const pourcentageTraitees = (statuts: Statuts) =>
  pourcentage(statuts.fait + statuts.nonFait, statuts);

const tendanceEntre = (avant: number, apres: number): Tendance => {
  const ecart = apres - avant;
  const signe = ecart > 0 ? '+' : '';
  const unite = Math.abs(ecart) > 1 ? 'pts' : 'pt';
  return { sens: sensDe(ecart), ecart: `${signe}${ecart} ${unite}` };
};

export const presenteStatuts = (
  libelles: Record<StatutOuADefinir, string>,
  debut: StatutsDates,
  actuels: Statuts
): PresentationStatuts => {
  const aujourdhui = new Date();
  const dateDuJour = formateDateCourte(aujourdhui);
  const dateDeDebut = formateDateCourte(debut.date);
  const debuteAujourdhui = dateDeDebut === dateDuJour;

  const etapes = [
    ...(debuteAujourdhui
      ? []
      : [{ titre: `Le ${dateDeDebut}`, statuts: debut.statuts }]),
    { titre: `Aujourd'hui (${dateDuJour})`, statuts: actuels },
  ];
  const traitees = etapes.map(({ statuts }) => pourcentageTraitees(statuts));
  const nombreMesures = total(actuels);

  return {
    anneaux: etapes.map(({ titre, statuts }) => ({
      titre,
      valeurs: STATUTS.map((id) => statuts[id]),
    })),
    description: [
      ...(debuteAujourdhui ? [] : ['Début et fin de la période']),
      `${nombreMesures} ${nombreMesures > 1 ? 'mesures' : 'mesure'}`,
      `Mesures traitées : ${traitees.map((t) => `${t} %`).join(' → ')}`,
    ].join(' · '),
    tableau: {
      colonnes: ['Statut', ...etapes.map(({ titre }) => titre)],
      lignes: STATUTS.map((id) => [
        libelles[id],
        ...etapes.map(
          ({ statuts }) =>
            `${statuts[id]} (${pourcentage(statuts[id], statuts)} %)`
        ),
      ]),
    },
    tendance: debuteAujourdhui
      ? undefined
      : tendanceEntre(traitees[0], traitees[1]),
  };
};
