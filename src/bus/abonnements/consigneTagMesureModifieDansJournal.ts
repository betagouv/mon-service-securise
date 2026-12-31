import { ConsigneurJournal } from './consigneurJournal.js';
import EvenementTagMesureModifie, {
  ActionSurTagMesure,
} from '../../modeles/journalMSS/evenementTagMesureModifie.js';
import { EvenementTagMesureAjoute } from '../evenementTagMesureAjoute.js';
import { EvenementTagMesureRetire } from '../evenementTagMesureRetire.js';

const consigneDansJournal = (action: ActionSurTagMesure) =>
  new ConsigneurJournal({
    gardes: ['idService', 'idMesure'],
    traduis: ({
      idService,
      idMesure,
    }: EvenementTagMesureAjoute | EvenementTagMesureRetire) =>
      new EvenementTagMesureModifie({ idService, idMesure, action }),
  }).consigne;

export const consigneTagMesureAjouteDansJournal = consigneDansJournal('ajout');
export const consigneTagMesureRetireDansJournal =
  consigneDansJournal('retrait');
