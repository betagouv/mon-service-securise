import { ConsigneurJournal } from './consigneurJournal.js';
import EvenementModelesMesureSpecifiqueImportesJournal from '../../modeles/journalMSS/evenementModelesMesureSpecifiqueImportes.js';
import EvenementModelesMesureSpecifiqueImportes from '../evenementModelesMesureSpecifiqueImportes.js';

export const consigneTeleversementModelesMesureSpecifiqueRealiseDansJournal =
  new ConsigneurJournal({
    gardes: ['idUtilisateur', 'nbModelesMesureSpecifiqueImportes'],
    traduis: ({
      idUtilisateur,
      nbModelesMesureSpecifiqueImportes,
    }: EvenementModelesMesureSpecifiqueImportes) =>
      new EvenementModelesMesureSpecifiqueImportesJournal({
        idUtilisateur,
        nbModelesMesureSpecifiqueImportes,
      }),
  }).consigne;
