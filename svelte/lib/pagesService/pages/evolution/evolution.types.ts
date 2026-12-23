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
  enDebutDePeriode: {
    creation: Situation;
    derniereHomologation?: Situation;
  };
};

export type EvolutionService = {
  situations: Situations;
  debutsDePeriode: DebutsDePeriode;
  indiceCyber: IndiceCyberMensuel[];
};

export type Tendance = {
  sens: 'hausse' | 'baisse' | 'stable';
  ecart: string;
};
