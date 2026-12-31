import { ConsigneurJournal } from './consigneurJournal.js';
import { EvenementCollaboratifServiceModifie } from '../../modeles/journalMSS/evenementCollaboratifServiceModifie.js';
import { EvenementAutorisationsServiceModifiees } from '../evenementAutorisationsServiceModifiees.js';

export const consigneAutorisationsModifieesDansJournal = new ConsigneurJournal({
  gardes: ['idService', 'autorisations'],
  traduis: ({
    idService,
    idActeur,
    autorisations,
  }: EvenementAutorisationsServiceModifiees) =>
    new EvenementCollaboratifServiceModifie({
      idService,
      idUtilisateur: idActeur,
      autorisations,
    }),
}).consigne;
