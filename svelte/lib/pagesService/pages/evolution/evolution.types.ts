export type IndiceCyberMensuel = {
  mois: string;
  indiceCyber: number;
  indiceCyberPersonnalise: number;
};

export type EvolutionService = {
  indiceCyber: IndiceCyberMensuel[];
};

export type Tendance = {
  sens: 'hausse' | 'baisse' | 'stable';
  ecart: string;
};
