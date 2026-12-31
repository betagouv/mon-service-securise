import { ConsigneurJournal } from './consigneurJournal.js';
import EvenementServiceMigreEnV2 from '../../modeles/journalMSS/evenementServiceMigreEnV2.js';
import EvenementServiceV1MigreEnV2 from '../evenementServiceV1MigreEnV2.js';

export const consigneServiceV1MigreEnV2 = new ConsigneurJournal({
  gardes: ['service', 'utilisateur'],
  traduis: ({ service, utilisateur }: EvenementServiceV1MigreEnV2) =>
    new EvenementServiceMigreEnV2({
      idService: service.id,
      idUtilisateur: utilisateur.id,
    }),
}).consigne;
