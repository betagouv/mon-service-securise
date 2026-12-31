import { ConsigneurJournal } from './consigneurJournal.js';
import EvenementProfilUtilisateurModifie from '../../modeles/journalMSS/evenementProfilUtilisateurModifie.js';
import EvenementUtilisateurInscrit from '../evenementUtilisateurInscrit.js';
import EvenementUtilisateurModifie from '../evenementUtilisateurModifie.js';

export const consigneProfilUtilisateurModifieDansJournal =
  new ConsigneurJournal({
    gardes: ['utilisateur'],
    traduis: ({
      utilisateur,
    }: EvenementUtilisateurInscrit | EvenementUtilisateurModifie) =>
      new EvenementProfilUtilisateurModifie(utilisateur),
  }).consigne;
