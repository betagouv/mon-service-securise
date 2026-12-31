import { ConsigneurJournal } from './consigneurJournal.js';
import EvenementGroupeEntitesCreeJournal from '../../modeles/journalMSS/evenementGroupeEntitesCree.js';
import { EvenementGroupeEntitesCree } from '../evenementGroupeEntitesCree.js';

export const consigneGroupeEntitesCreeDansJournal = new ConsigneurJournal({
  gardes: ['groupe'],
  traduis: ({ groupe }: EvenementGroupeEntitesCree) => {
    const { id, idUtilisateur } = groupe.donnees();
    return new EvenementGroupeEntitesCreeJournal({
      idGroupe: id,
      idUtilisateur,
    });
  },
}).consigne;
