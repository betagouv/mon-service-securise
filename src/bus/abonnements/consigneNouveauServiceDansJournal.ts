import { ConsigneurJournal } from './consigneurJournal.js';
import EvenementNouveauServiceCreeJournal from '../../modeles/journalMSS/evenementNouveauServiceCree.js';
import { UUID } from '../../typesBasiques.js';
import { EvenementNouveauServiceCree } from '../evenementNouveauServiceCree.js';

export const consigneNouveauServiceDansJournal = new ConsigneurJournal({
  gardes: ['service', 'utilisateur'],
  traduis: ({ service, utilisateur }: EvenementNouveauServiceCree) =>
    new EvenementNouveauServiceCreeJournal({
      idService: service.id,
      idUtilisateur: utilisateur.id as UUID,
      versionService: service.version(),
    }),
}).consigne;
