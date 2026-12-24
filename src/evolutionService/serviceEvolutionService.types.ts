import { PointEvolutionIndiceCyber } from '../modeles/evolutionIndiceCyber.types.js';
import { StatistiquesDUneCategorie } from '../modeles/statistiquesMesures.js';

export type IndiceCyberMensuel = {
  mois: string;
  indiceCyber: number;
  indiceCyberPersonnalise: number;
};

export type DebutsDePeriode = {
  creation: string;
  derniereHomologation?: string;
};

export type StatutsDates = {
  date: string;
  statuts: StatistiquesDUneCategorie;
};

export type StatutsDesMesures = {
  actuels: StatistiquesDUneCategorie;
  enDebutDePeriode: {
    creation: StatutsDates;
    derniereHomologation?: StatutsDates;
  };
};

export type EvolutionService = {
  debutsDePeriode: DebutsDePeriode;
  statutsDesMesures: StatutsDesMesures;
  indiceCyber: IndiceCyberMensuel[];
};

export type IndicesCyber = Pick<
  PointEvolutionIndiceCyber,
  'indiceCyber' | 'indiceCyberPersonnalise'
>;
