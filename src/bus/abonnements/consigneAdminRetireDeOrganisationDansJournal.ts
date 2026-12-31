import { ConsigneurJournal } from './consigneurJournal.js';
import EvenementAdminRetireDeOrganisationJournal from '../../modeles/journalMSS/evenementAdminRetireDeOrganisation.js';
import { EvenementAdminRetireDeOrganisation } from '../evenementAdminRetireDeOrganisation.js';

export const consigneAdminRetireDeOrganisationDansJournal =
  new ConsigneurJournal({
    gardes: ['idActeur', 'idCible', 'siret'],
    traduis: ({
      idActeur,
      idCible,
      siret,
    }: EvenementAdminRetireDeOrganisation) =>
      new EvenementAdminRetireDeOrganisationJournal({
        idActeur,
        idCible,
        siret,
      }),
  }).consigne;
