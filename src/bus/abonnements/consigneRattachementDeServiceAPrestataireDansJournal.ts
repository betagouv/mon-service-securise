import { ConsigneurJournal } from './consigneurJournal.js';
import EvenementServiceRattacheAPrestataireJournal from '../../modeles/journalMSS/evenementServiceRattacheAPrestataire.js';
import { EvenementServiceRattacheAPrestataire } from '../evenementServiceRattacheAPrestataire.js';

export const consigneRattachementDeServiceAPrestataireDansJournal =
  new ConsigneurJournal({
    gardes: ['idService', 'codePrestataire'],
    traduis: ({
      idService,
      codePrestataire,
    }: EvenementServiceRattacheAPrestataire) =>
      new EvenementServiceRattacheAPrestataireJournal({
        idService,
        codePrestataire,
      }),
  }).consigne;
