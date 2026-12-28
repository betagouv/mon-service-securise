import type {
  JalonsDuService,
  IndiceCyberMensuel,
  Jalon,
} from './evolution.types';

export const jalonParDefaut = (jalons: JalonsDuService): Jalon =>
  jalons.derniereHomologation ? 'derniereHomologation' : 'creation';

export const depuis = (evolution: IndiceCyberMensuel[], debut: string) => {
  const moisDeDebut = debut.slice(0, 'AAAA-MM'.length);
  return evolution.filter(({ mois }) => mois >= moisDeDebut);
};
