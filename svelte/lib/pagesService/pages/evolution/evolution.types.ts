import type { StatutMesure } from '../../../modeles/modeleMesure';

export type IndiceCyberMensuel = {
  mois: string;
  indiceCyber: number;
  indiceCyberPersonnalise: number;
};

export type Periode = 'derniereHomologation' | 'creation';

export type DebutsDePeriode = {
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
  enDebutDePeriode: {
    creation: StatutsDates;
    derniereHomologation?: StatutsDates;
  };
};

export type EvolutionService = {
  statutsDesMesures: StatutsDesMesures;
  debutsDePeriode: DebutsDePeriode;
  indiceCyber: IndiceCyberMensuel[];
};

export type Tendance = {
  sens: 'hausse' | 'baisse' | 'stable';
  ecart: string;
};
