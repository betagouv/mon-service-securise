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

export type EvolutionService = {
  debutsDePeriode: DebutsDePeriode;
  indiceCyber: IndiceCyberMensuel[];
};

export type Tendance = {
  sens: 'hausse' | 'baisse' | 'stable';
  ecart: string;
};
