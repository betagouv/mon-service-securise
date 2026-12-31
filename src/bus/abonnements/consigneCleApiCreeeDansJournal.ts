import { ConsigneurJournal } from './consigneurJournal.js';
import EvenementCleApiCreeeJournal from '../../modeles/journalMSS/evenementCleApiCreee.js';
import { EvenementCleApiCreee } from '../evenementCleApiCreee.js';

export const consigneCleApiCreeeDansJournal = new ConsigneurJournal({
  gardes: ['cle', 'dureeValiditeEnJours'],
  traduis: ({ cle, dureeValiditeEnJours }: EvenementCleApiCreee) => {
    const { id, idUtilisateur, dateCreation, dateExpiration } = cle.donnees();
    return new EvenementCleApiCreeeJournal({
      idCle: id,
      idUtilisateur,
      dureeValiditeEnJours,
      dateCreation,
      dateExpiration,
    });
  },
}).consigne;
