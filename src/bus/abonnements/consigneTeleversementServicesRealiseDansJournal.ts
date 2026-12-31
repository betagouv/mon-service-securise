import { ConsigneurJournal } from './consigneurJournal.js';
import EvenementServicesImportesJournal from '../../modeles/journalMSS/evenementServicesImportes.js';
import EvenementServicesImportes from '../evenementServicesImportes.js';

export const consigneTeleversementServicesRealiseDansJournal =
  new ConsigneurJournal({
    gardes: ['idUtilisateur', 'nbServicesImportes'],
    traduis: ({
      idUtilisateur,
      nbServicesImportes,
    }: EvenementServicesImportes) =>
      new EvenementServicesImportesJournal({
        idUtilisateur,
        nbServicesImportes,
      }),
  }).consigne;
