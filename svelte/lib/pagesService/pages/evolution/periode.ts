import type {
  DebutsDePeriode,
  IndiceCyberMensuel,
  Periode,
} from './evolution.types';

export const periodeParDefaut = (debuts: DebutsDePeriode): Periode =>
  debuts.derniereHomologation ? 'derniereHomologation' : 'creation';

export const depuis = (evolution: IndiceCyberMensuel[], debut: string) => {
  const moisDeDebut = debut.slice(0, 'AAAA-MM'.length);
  return evolution.filter(({ mois }) => mois >= moisDeDebut);
};
