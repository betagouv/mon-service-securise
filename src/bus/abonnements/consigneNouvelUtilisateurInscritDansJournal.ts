import { ConsigneurJournal } from './consigneurJournal.js';
import EvenementNouvelUtilisateurInscrit from '../../modeles/journalMSS/evenementNouvelUtilisateurInscrit.js';
import EvenementUtilisateurInscrit from '../evenementUtilisateurInscrit.js';

export const consigneNouvelUtilisateurInscritDansJournal =
  new ConsigneurJournal({
    gardes: ['utilisateur'],
    traduis: ({ utilisateur }: EvenementUtilisateurInscrit) =>
      new EvenementNouvelUtilisateurInscrit({ idUtilisateur: utilisateur.id }),
  }).consigne;
