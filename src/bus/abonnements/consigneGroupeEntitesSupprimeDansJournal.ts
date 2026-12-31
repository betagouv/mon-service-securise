import { ConsigneurJournal } from './consigneurJournal.js';
import EvenementGroupeEntitesSupprimeJournal from '../../modeles/journalMSS/evenementGroupeEntitesSupprime.js';
import { EvenementGroupeEntitesSupprime } from '../evenementGroupeEntitesSupprime.js';

export const consigneGroupeEntitesSupprimeDansJournal = new ConsigneurJournal({
  gardes: ['groupe'],
  traduis: ({ groupe }: EvenementGroupeEntitesSupprime) => {
    const { id, idUtilisateur } = groupe.donnees();
    return new EvenementGroupeEntitesSupprimeJournal({
      idGroupe: id,
      idUtilisateur,
    });
  },
}).consigne;
