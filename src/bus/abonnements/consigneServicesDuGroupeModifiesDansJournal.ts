import { ConsigneurJournal } from './consigneurJournal.js';
import EvenementServicesDuGroupeModifiesJournal from '../../modeles/journalMSS/evenementServicesDuGroupeModifies.js';
import { EvenementServicesDuGroupeModifies } from '../evenementServicesDuGroupeModifies.js';

export const consigneServicesDuGroupeModifiesDansJournal =
  new ConsigneurJournal({
    gardes: ['groupe'],
    traduis: ({
      groupe,
      nombreServicesAssocies,
    }: EvenementServicesDuGroupeModifies) => {
      const { id, idUtilisateur } = groupe.donnees();
      return new EvenementServicesDuGroupeModifiesJournal({
        idGroupe: id,
        idUtilisateur,
        nombreServicesAssocies,
      });
    },
  }).consigne;
