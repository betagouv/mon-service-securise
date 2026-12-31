import { ConsigneurJournal } from './consigneurJournal.js';
import EvenementGroupeServicesCreeJournal from '../../modeles/journalMSS/evenementGroupeServicesCree.js';
import { EvenementGroupeServicesCree } from '../evenementGroupeServicesCree.js';

export const consigneGroupeServicesCreeDansJournal = new ConsigneurJournal({
  gardes: ['groupe'],
  traduis: ({ groupe }: EvenementGroupeServicesCree) => {
    const { id, idUtilisateur } = groupe.donnees();
    return new EvenementGroupeServicesCreeJournal({
      idGroupe: id,
      idUtilisateur,
    });
  },
}).consigne;
