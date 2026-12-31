import { ConsigneurJournal } from './consigneurJournal.js';
import { EvenementCollaboratifServiceModifie } from '../../modeles/journalMSS/evenementCollaboratifServiceModifie.js';
import { Autorisation } from '../../modeles/autorisations/autorisation.js';
import { EvenementNouveauServiceCree } from '../evenementNouveauServiceCree.js';

const { PROPRIETAIRE } = Autorisation.RESUME_NIVEAU_DROIT;

export const consigneProprietaireCreeUnServiceDansJournal =
  new ConsigneurJournal({
    gardes: ['service', 'utilisateur'],
    traduis: ({ service, utilisateur }: EvenementNouveauServiceCree) =>
      new EvenementCollaboratifServiceModifie({
        idService: service.id,
        idUtilisateur: utilisateur.id,
        autorisations: [{ idUtilisateur: utilisateur.id, droit: PROPRIETAIRE }],
      }),
  }).consigne;
