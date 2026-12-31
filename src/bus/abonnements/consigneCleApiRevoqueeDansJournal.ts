import { ConsigneurJournal } from './consigneurJournal.js';
import EvenementCleApiRevoqueeJournal from '../../modeles/journalMSS/evenementCleApiRevoquee.js';
import { EvenementCleApiRevoquee } from '../evenementCleApiRevoquee.js';

export const consigneCleApiRevoqueeDansJournal = new ConsigneurJournal({
  gardes: ['cle'],
  traduis: ({ cle }: EvenementCleApiRevoquee) => {
    const { id, idUtilisateur, dateRevocation } = cle.donnees();
    return new EvenementCleApiRevoqueeJournal({
      idCle: id,
      idUtilisateur,
      dateRevocation: dateRevocation!,
    });
  },
}).consigne;
