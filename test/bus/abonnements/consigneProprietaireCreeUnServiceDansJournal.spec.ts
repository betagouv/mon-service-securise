import * as AdaptateurJournalMSSMemoire from '../../../src/adaptateurs/adaptateurJournalMSSMemoire.js';
import {
  AdaptateurJournalMSS,
  EvenementJournal,
} from '../../../src/adaptateurs/adaptateurJournalMSS.interface.js';
import { unService } from '../../constructeurs/constructeurService.js';
import { unUtilisateur } from '../../constructeurs/constructeurUtilisateur.js';
import { consigneProprietaireCreeUnServiceDansJournal } from '../../../src/bus/abonnements/consigneProprietaireCreeUnServiceDansJournal.js';

type DonneesCollaboratif = {
  idUtilisateur: string;
  autorisations: Array<{ idUtilisateur: string; droit: string }>;
};

describe("L'abonnement qui consigne (dans le journal MSS) le lien entre un propriétaire et son nouveau service", () => {
  let adaptateurJournal: AdaptateurJournalMSS;

  beforeEach(() => {
    adaptateurJournal = AdaptateurJournalMSSMemoire.nouvelAdaptateur();
  });

  it('consigne un événement de "collaboratif de service modifié" indiquant que l\'utilisateur est le propriétaire du service', async () => {
    let evenementRecu: EvenementJournal;
    adaptateurJournal.consigneEvenement = async (evenement) => {
      evenementRecu = evenement;
    };

    await consigneProprietaireCreeUnServiceDansJournal({ adaptateurJournal })({
      service: unService().avecId('123').construis(),
      utilisateur: unUtilisateur().avecId('ABC').construis(),
    });

    expect(evenementRecu!.type).toBe('COLLABORATIF_SERVICE_MODIFIE');
    const { autorisations } = evenementRecu!.donnees as DonneesCollaboratif;
    expect(autorisations.length).toBe(1);
    expect(autorisations[0].idUtilisateur).toBeDefined();
    expect(autorisations[0].droit).toBe('PROPRIETAIRE');
  });

  it("consigne le créateur du service comme auteur de l'événement", async () => {
    let evenementRecu: EvenementJournal;
    adaptateurJournal.consigneEvenement = async (evenement) => {
      evenementRecu = evenement;
    };

    await consigneProprietaireCreeUnServiceDansJournal({ adaptateurJournal })({
      service: unService().avecId('123').construis(),
      utilisateur: unUtilisateur().avecId('ABC').construis(),
    });

    const { idUtilisateur, autorisations } = evenementRecu!
      .donnees as DonneesCollaboratif;
    expect(idUtilisateur).toBeDefined();
    expect(idUtilisateur).toBe(autorisations[0].idUtilisateur);
  });
});
