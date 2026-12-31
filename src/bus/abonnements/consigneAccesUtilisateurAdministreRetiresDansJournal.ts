import { ConsigneurJournal } from './consigneurJournal.js';
import EvenementAccesUtilisateurAdministreRetiresJournal from '../../modeles/journalMSS/evenementAccesUtilisateurAdministreRetires.js';
import { EvenementAccesUtilisateurAdministreRetires } from '../evenementAccesUtilisateurAdministreRetires.js';

export const consigneAccesUtilisateurAdministreRetiresDansJournal =
  new ConsigneurJournal({
    gardes: ['idAdmin', 'idUtilisateurAdministre', 'idsServices'],
    traduis: ({
      idAdmin,
      idUtilisateurAdministre,
      idsServices,
    }: EvenementAccesUtilisateurAdministreRetires) =>
      new EvenementAccesUtilisateurAdministreRetiresJournal({
        idAdmin,
        idUtilisateurAdministre,
        idsServices,
      }),
  }).consigne;
