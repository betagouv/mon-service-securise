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

export type DecompteMesuresPlanAction = {
  mesuresP1NonFaites: number;
  mesuresEcheanceDepassee: number;
};

export type SituationHistorisee = {
  date: string;
  indiceCyber: number;
  indiceCyberPersonnalise: number;
  statuts: StatistiquesDUneCategorie;
};

export type Situation = SituationHistorisee & DecompteMesuresPlanAction;

export type Situations = {
  actuelle: Situation;
  enDebutDePeriode: {
    creation: Situation;
    derniereHomologation?: Situation;
  };
};

export type EvolutionService = {
  debutsDePeriode: DebutsDePeriode;
  situations: Situations;
  indiceCyber: IndiceCyberMensuel[];
};

export type IndicesCyber = Pick<
  PointEvolutionIndiceCyber,
  'indiceCyber' | 'indiceCyberPersonnalise'
>;
