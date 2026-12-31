import { ConsigneurJournal } from './consigneurJournal.js';
import EvenementSimulationMigrationReferentielCreeeJournal from '../../modeles/journalMSS/evenementSimulationMigrationReferentielCreee.js';
import EvenementSimulationMigrationReferentielCreee from '../evenementSimulationMigrationReferentielCreee.js';

export const consigneSimulationMigrationReferentielCreee =
  new ConsigneurJournal({
    gardes: ['service'],
    traduis: ({ service }: EvenementSimulationMigrationReferentielCreee) =>
      new EvenementSimulationMigrationReferentielCreeeJournal({
        idService: service.id,
      }),
  }).consigne;
