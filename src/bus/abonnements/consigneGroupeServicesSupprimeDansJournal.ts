import { ConsigneurJournal } from './consigneurJournal.js';
import EvenementGroupeServicesSupprimeJournal from '../../modeles/journalMSS/evenementGroupeServicesSupprime.js';
import { EvenementGroupeServicesSupprime } from '../evenementGroupeServicesSupprime.js';

export const consigneGroupeServicesSupprimeDansJournal = new ConsigneurJournal({
  gardes: ['groupe'],
  traduis: ({ groupe }: EvenementGroupeServicesSupprime) => {
    const { id, idUtilisateur } = groupe.donnees();
    return new EvenementGroupeServicesSupprimeJournal({
      idGroupe: id,
      idUtilisateur,
    });
  },
}).consigne;
