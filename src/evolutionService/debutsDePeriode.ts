import Service from '../modeles/service.js';
import { PointEvolutionIndiceCyber } from '../modeles/evolutionIndiceCyber.types.js';
import { enJour } from '../utilitaires/date.js';
import { DebutsDePeriode } from './serviceEvolutionService.types.js';

export const debutsDePeriodeDuService = (
  service: Service,
  historique: PointEvolutionIndiceCyber[],
  maintenant: Date
): DebutsDePeriode => {
  const premierIndiceConnu = historique[0]?.date ?? maintenant;
  const dateHomologation =
    service.dossiers.dossierActif()?.decision.dateHomologation;
  const homologationEffective =
    dateHomologation && new Date(dateHomologation) <= maintenant;

  return {
    creation: enJour(premierIndiceConnu),
    ...(homologationEffective && {
      derniereHomologation: enJour(new Date(dateHomologation)),
    }),
  };
};
