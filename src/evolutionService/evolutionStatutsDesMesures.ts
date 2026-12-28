import Service from '../modeles/service.js';
import { PointEvolutionIndiceCyber } from '../modeles/evolutionIndiceCyber.types.js';
import { enJour } from '../utilitaires/date.js';
import {
  DebutsDePeriode,
  StatutsDates,
  StatutsDesMesures,
} from './serviceEvolutionService.types.js';

export const evolutionStatutsDesMesures = (
  service: Service,
  historique: PointEvolutionIndiceCyber[],
  { derniereHomologation }: DebutsDePeriode,
  maintenant: Date
): StatutsDesMesures => {
  const actuels = service
    .statistiquesMesuresGeneralesEtSpecifiques(false)
    .totauxParCategorie();
  const statutsConnus = historique.map((point) => ({
    date: enJour(point.date),
    statuts: point.mesuresParStatut,
  }));
  const premiersStatutsConnus = statutsConnus[0] ?? {
    date: enJour(maintenant),
    statuts: actuels,
  };

  const statutsLe = (jour: string): StatutsDates => {
    const derniersConnus = statutsConnus.findLast(({ date }) => date <= jour);
    return derniersConnus
      ? { date: jour, statuts: derniersConnus.statuts }
      : premiersStatutsConnus;
  };

  return {
    actuels,
    enDebutDePeriode: {
      creation: premiersStatutsConnus,
      ...(derniereHomologation && {
        derniereHomologation: statutsLe(derniereHomologation),
      }),
    },
  };
};
