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

export type StatutsDates = {
  date: string;
  statuts: Record<StatutOuADefinir, number>;
};

export type StatutsDesMesures = {
  actuels: StatutsDates['statuts'];
  parJalon: {
    creation: StatutsDates;
    derniereHomologation?: StatutsDates;
  };
};

export type EvolutionService = {
  statutsDesMesures: StatutsDesMesures;
  jalons: JalonsDuService;
  indiceCyber: IndiceCyberMensuel[];
};

export type Tendance = {
  sens: 'hausse' | 'baisse' | 'stable';
  ecart: string;
};
