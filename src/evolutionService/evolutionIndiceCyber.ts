import Service from '../modeles/service.js';
import { PointEvolutionIndiceCyber } from '../modeles/evolutionIndiceCyber.types.js';
import { debutDeMois, premierJourMoisSuivant } from '../utilitaires/date.js';
import {
  IndiceCyberMensuel,
  IndicesCyber,
} from './serviceEvolutionService.types.js';

const enIndiceMensuel = (
  premierJourDuMois: string,
  { indiceCyber, indiceCyberPersonnalise }: IndicesCyber
): IndiceCyberMensuel => ({
  mois: premierJourDuMois.slice(0, 'AAAA-MM'.length),
  indiceCyber: indiceCyber.total,
  indiceCyberPersonnalise: indiceCyberPersonnalise.total,
});

const indicesDesMoisPasses = (
  historique: PointEvolutionIndiceCyber[],
  moisCourant: string
): IndiceCyberMensuel[] => {
  if (historique.length === 0) return [];

  const dernierPointParMois = new Map(
    historique.map((point) => [debutDeMois(point.date), point])
  );
  const indices: IndiceCyberMensuel[] = [];
  let dernierPointConnu = historique[0];

  for (
    let mois = debutDeMois(dernierPointConnu.date);
    mois < moisCourant;
    mois = premierJourMoisSuivant(mois)
  ) {
    dernierPointConnu = dernierPointParMois.get(mois) ?? dernierPointConnu;
    indices.push(enIndiceMensuel(mois, dernierPointConnu));
  }

  return indices;
};

export const evolutionIndiceCyber = (
  service: Service,
  historique: PointEvolutionIndiceCyber[],
  maintenant: Date
): IndiceCyberMensuel[] => {
  const moisCourant = debutDeMois(maintenant);
  const indicesActuels = {
    indiceCyber: service.indiceCyber(),
    indiceCyberPersonnalise: service.indiceCyberPersonnalise(),
  };

  return [
    ...indicesDesMoisPasses(historique, moisCourant),
    enIndiceMensuel(moisCourant, indicesActuels),
  ];
};
