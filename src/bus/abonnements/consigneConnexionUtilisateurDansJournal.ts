import { ConsigneurJournal } from './consigneurJournal.js';
import EvenementConnexionUtilisateur from '../../modeles/journalMSS/evenementConnexionUtilisateur.js';
import EvenementNouvelleConnexionUtilisateur from '../evenementNouvelleConnexionUtilisateur.js';

export const consigneConnexionUtilisateurDansJournal = new ConsigneurJournal({
  gardes: [
    'idUtilisateur',
    'dateDerniereConnexion',
    'source',
    'connexionAvecMFA',
  ],
  traduis: (evenement: EvenementNouvelleConnexionUtilisateur) =>
    new EvenementConnexionUtilisateur(evenement),
}).consigne;
