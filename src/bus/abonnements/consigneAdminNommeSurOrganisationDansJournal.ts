import { ConsigneurJournal } from './consigneurJournal.js';
import EvenementAdminNommeSurOrganisationJournal from '../../modeles/journalMSS/evenementAdminNommeSurOrganisation.js';
import { EvenementAdminNommeSurOrganisation } from '../evenementAdminNommeSurOrganisation.js';

export const consigneAdminNommeSurOrganisationDansJournal =
  new ConsigneurJournal({
    gardes: ['idActeur', 'idCible', 'siret'],
    traduis: ({
      idActeur,
      idCible,
      siret,
    }: EvenementAdminNommeSurOrganisation) =>
      new EvenementAdminNommeSurOrganisationJournal({
        idActeur,
        idCible,
        siret,
      }),
  }).consigne;
