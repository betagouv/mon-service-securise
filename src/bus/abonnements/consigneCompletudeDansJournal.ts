import { ConsigneurJournal } from './consigneurJournal.js';
import EvenementCompletudeServiceModifiee from '../../modeles/journalMSS/evenementCompletudeServiceModifiee.js';
import Service from '../../modeles/service.js';
import Utilisateur from '../../modeles/utilisateur.js';
import { UUID } from '../../typesBasiques.js';

type EvenementSurService = { service: Service; utilisateur?: Utilisateur };

export const consigneCompletudeDansJournal = new ConsigneurJournal({
  gardes: ['service'],
  traduis: ({ service, utilisateur }: EvenementSurService) =>
    new EvenementCompletudeServiceModifiee({
      service,
      idUtilisateur: utilisateur?.id as UUID | undefined,
    }),
}).consigne;
