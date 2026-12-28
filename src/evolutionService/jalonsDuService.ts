import Service from '../modeles/service.js';
import { PointEvolutionIndiceCyber } from '../modeles/evolutionIndiceCyber.types.js';
import { enJour } from '../utilitaires/date.js';
import { JalonsDuService } from './serviceEvolutionService.types.js';

export const jalonsDuService = (
  service: Service,
  historique: PointEvolutionIndiceCyber[],
  maintenant: Date
): JalonsDuService => {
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
