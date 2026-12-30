import Service from '../modeles/service.js';
import { dateEnIso } from '../utilitaires/date.js';
import { HomologationARenouveler } from './serviceEvolutionService.types.js';

export const homologationARenouveler = (
  service: Service
): HomologationARenouveler | undefined => {
  const { dossiers } = service;
  const dossier = dossiers.dossierActif();
  const statut = dossier?.statutHomologation();
  if (statut !== 'bientotExpiree' && statut !== 'expiree') return undefined;

  return {
    statut,
    dateHomologation: dateEnIso(dossier.decision.dateHomologation),
    dateExpiration: dateEnIso(dossier.dateProchaineHomologation()),
    dureeValidite: dossier.decision.descriptionDureeValidite(),
    estUnRenouvellement: dossiers.aDesHomologationsPrecedentes(),
  };
};
