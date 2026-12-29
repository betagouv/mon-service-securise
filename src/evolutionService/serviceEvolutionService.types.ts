import { PointEvolutionIndiceCyber } from '../modeles/evolutionIndiceCyber.types.js';
import { StatistiquesDUneCategorie } from '../modeles/statistiquesMesures.js';

export type IndiceCyberMensuel = {
  mois: string;
  indiceCyber: number;
  indiceCyberPersonnalise: number;
};

export type JalonsDuService = {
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
  parJalon: {
    creation: Situation;
    derniereHomologation?: Situation;
  };
};

export type HomologationARenouveler = {
  statut: 'bientotExpiree' | 'expiree';
  dateHomologation: string;
  dateExpiration: string;
  dureeValidite: string;
  estUnRenouvellement: boolean;
};

export type EvolutionService = {
  jalons: JalonsDuService;
  homologationARenouveler?: HomologationARenouveler;
  situations: Situations;
  indiceCyber: IndiceCyberMensuel[];
};

export type IndicesCyber = Pick<
  PointEvolutionIndiceCyber,
  'indiceCyber' | 'indiceCyberPersonnalise'
>;
