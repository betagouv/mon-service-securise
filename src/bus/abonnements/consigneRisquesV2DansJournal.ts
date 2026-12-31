import { ConsigneurJournal } from './consigneurJournal.js';
import { EvenementRisquesV2ServiceModifies as EvenementRisquesV2ServiceModifiesJournal } from '../../modeles/journalMSS/evenementRisquesV2ServiceModifies.js';
import { EvenementRisquesV2ServiceModifies } from '../evenementRisquesV2ServiceModifies.js';

export const consigneRisquesV2DansJournal = new ConsigneurJournal({
  gardes: ['idService', 'idUtilisateur', 'risques'],
  traduis: ({
    idService,
    idUtilisateur,
    risques,
  }: EvenementRisquesV2ServiceModifies) =>
    new EvenementRisquesV2ServiceModifiesJournal(
      idService,
      idUtilisateur,
      risques
    ),
}).consigne;
