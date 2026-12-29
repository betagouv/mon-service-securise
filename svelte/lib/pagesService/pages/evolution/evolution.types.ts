import type { StatutMesure } from '../../../modeles/modeleMesure';

export type IndiceCyberMensuel = {
  mois: string;
  indiceCyber: number;
  indiceCyberPersonnalise: number;
};

export type Jalon = 'derniereHomologation' | 'creation';

export type JalonsDuService = {
  creation: string;
  derniereHomologation?: string;
};

export type StatutOuADefinir = StatutMesure | 'sansStatut';

export type Situation = {
  date: string;
  indiceCyber: number;
  indiceCyberPersonnalise: number;
  statuts: Record<StatutOuADefinir, number>;
  mesuresP1NonFaites: number;
  mesuresEcheanceDepassee: number;
};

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
  homologationARenouveler?: HomologationARenouveler;
  situations: Situations;
  jalons: JalonsDuService;
  indiceCyber: IndiceCyberMensuel[];
};

export type Tendance = {
  sens: 'hausse' | 'baisse' | 'stable';
  ecart: string;
};
