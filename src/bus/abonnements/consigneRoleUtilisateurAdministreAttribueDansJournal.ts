import { ConsigneurJournal } from './consigneurJournal.js';
import EvenementRoleUtilisateurAdministreAttribueJournal from '../../modeles/journalMSS/evenementRoleUtilisateurAdministreAttribue.js';
import { EvenementRoleUtilisateurAdministreAttribue } from '../evenementRoleUtilisateurAdministreAttribue.js';

export const consigneRoleUtilisateurAdministreAttribueDansJournal =
  new ConsigneurJournal({
    gardes: ['idAdmin', 'idUtilisateurAdministre', 'role', 'idsServices'],
    traduis: ({
      idAdmin,
      idUtilisateurAdministre,
      role,
      idsServices,
    }: EvenementRoleUtilisateurAdministreAttribue) =>
      new EvenementRoleUtilisateurAdministreAttribueJournal({
        idAdmin,
        idUtilisateurAdministre,
        role,
        idsServices,
      }),
  }).consigne;
