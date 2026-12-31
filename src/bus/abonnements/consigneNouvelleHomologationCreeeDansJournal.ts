import { ConsigneurJournal } from './consigneurJournal.js';
import { AdaptateurJournalMSS } from '../../adaptateurs/adaptateurJournalMSS.interface.js';
import EvenementNouvelleHomologationCreee from '../../modeles/journalMSS/evenementNouvelleHomologationCreee.js';
import Dossier from '../../modeles/dossier.js';
import { TousReferentiels } from '../../referentiel.interface.js';
import { UUID } from '../../typesBasiques.js';

type EvenementSurDossier = {
  idService: UUID;
  idUtilisateur: UUID;
  dossier: Dossier;
  importe?: boolean;
};

type Dependances = {
  adaptateurJournal: AdaptateurJournalMSS;
  referentiel: TousReferentiels;
};

export const consigneNouvelleHomologationCreeeDansJournal =
  new ConsigneurJournal({
    gardes: ['idService', 'dossier'],
    traduis: (
      { idService, idUtilisateur, dossier, importe }: EvenementSurDossier,
      { referentiel }: Dependances
    ) => {
      const { dateHomologation, dureeValidite, refusee } = dossier.decision;

      return new EvenementNouvelleHomologationCreee({
        idService,
        idUtilisateur,
        dateHomologation,
        dureeHomologationMois: referentiel.nbMoisDecalage(dureeValidite!),
        refusee,
        importe,
      });
    },
  }).consigne;
