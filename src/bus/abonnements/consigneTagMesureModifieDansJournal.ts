import { AdaptateurJournalMSS } from '../../adaptateurs/adaptateurJournalMSS.interface.js';
import EvenementTagMesureModifie, {
  ActionSurTagMesure,
} from '../../modeles/journalMSS/evenementTagMesureModifie.js';
import { EvenementTagMesureAjoute } from '../evenementTagMesureAjoute.js';
import { EvenementTagMesureRetire } from '../evenementTagMesureRetire.js';

type Dependances = { adaptateurJournal: AdaptateurJournalMSS };

const consigneDansJournal =
  (action: ActionSurTagMesure) =>
  ({ adaptateurJournal }: Dependances) =>
  async ({
    idService,
    idMesure,
  }: EvenementTagMesureAjoute | EvenementTagMesureRetire) => {
    const evenement = new EvenementTagMesureModifie({
      idService,
      idMesure,
      action,
    });

    await adaptateurJournal.consigneEvenement(evenement.toJSON());
  };

export const consigneTagMesureAjouteDansJournal = consigneDansJournal('ajout');
export const consigneTagMesureRetireDansJournal =
  consigneDansJournal('retrait');
