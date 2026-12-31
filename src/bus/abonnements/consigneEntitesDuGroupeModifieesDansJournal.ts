import { ConsigneurJournal } from './consigneurJournal.js';
import EvenementEntitesDuGroupeModifieesJournal from '../../modeles/journalMSS/evenementEntitesDuGroupeModifiees.js';
import { EvenementEntitesDuGroupeModifiees } from '../evenementEntitesDuGroupeModifiees.js';

export const consigneEntitesDuGroupeModifieesDansJournal =
  new ConsigneurJournal({
    gardes: ['groupe'],
    traduis: ({ groupe }: EvenementEntitesDuGroupeModifiees) => {
      const { id, idUtilisateur, siretsAssocies } = groupe.donnees();
      return new EvenementEntitesDuGroupeModifieesJournal({
        idGroupe: id,
        idUtilisateur,
        nombreEntitesAssociees: siretsAssocies.length,
      });
    },
  }).consigne;
