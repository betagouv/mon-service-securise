import { ConsigneurJournal } from './consigneurJournal.js';
import EvenementCguAcceptees from '../../modeles/journalMSS/evenementCguAcceptees.js';
import { EvenementCguAccepteesParUtilisateur } from '../evenementCguAccepteesParUtilisateur.js';

export const consigneAcceptationCguDansJournal = new ConsigneurJournal({
  gardes: ['idUtilisateur', 'cguAcceptees'],
  traduis: ({
    idUtilisateur,
    cguAcceptees,
  }: EvenementCguAccepteesParUtilisateur) =>
    new EvenementCguAcceptees({ idUtilisateur, cguAcceptees }),
}).consigne;
