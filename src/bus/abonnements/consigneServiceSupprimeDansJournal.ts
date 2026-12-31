import { ConsigneurJournal } from './consigneurJournal.js';
import EvenementServiceSupprimeJournal from '../../modeles/journalMSS/evenementServiceSupprime.js';
import EvenementServiceSupprime from '../evenementServiceSupprime.js';

export const consigneServiceSupprimeDansJournal = new ConsigneurJournal({
  gardes: ['idService'],
  traduis: ({ idService }: EvenementServiceSupprime) =>
    new EvenementServiceSupprimeJournal({ idService }),
}).consigne;
