import * as AdaptateurJournalMSSMemoire from '../../../src/adaptateurs/adaptateurJournalMSSMemoire.js';
import {
  AdaptateurJournalMSS,
  EvenementJournal,
} from '../../../src/adaptateurs/adaptateurJournalMSS.interface.js';
import { consigneNouvelleHomologationCreeeDansJournal } from '../../../src/bus/abonnements/consigneNouvelleHomologationCreeeDansJournal.js';
import { unDossier } from '../../constructeurs/constructeurDossier.js';
import { creeReferentiel } from '../../../src/referentiel.js';
import { TousReferentiels } from '../../../src/referentiel.interface.js';
import { unUUID } from '../../constructeurs/UUID.js';

describe("L'abonnement qui consigne (dans le journal MSS) la finalisation d'un dossier d'homologation", () => {
  let adaptateurJournal: AdaptateurJournalMSS;
  let referentiel: TousReferentiels;

  beforeEach(() => {
    adaptateurJournal = AdaptateurJournalMSSMemoire.nouvelAdaptateur();
    referentiel = creeReferentiel();
  });

  it('consigne un événement de "nouvelle homologation créée"', async () => {
    let evenementRecu: EvenementJournal;
    adaptateurJournal.consigneEvenement = async (evenement) => {
      evenementRecu = evenement;
    };

    await consigneNouvelleHomologationCreeeDansJournal({
      adaptateurJournal,
      referentiel,
    })({
      idService: unUUID('S'),
      idUtilisateur: unUUID('U'),
      dossier: unDossier(referentiel).quiEstComplet().quiEstActif().construis(),
    });

    expect(evenementRecu!.type).toBe('NOUVELLE_HOMOLOGATION_CREEE');
  });

  it("consigne la durée de l'homologation en mois", async () => {
    let evenementRecu: EvenementJournal;
    adaptateurJournal.consigneEvenement = async (evenement) => {
      evenementRecu = evenement;
    };

    await consigneNouvelleHomologationCreeeDansJournal({
      adaptateurJournal,
      referentiel,
    })({
      idService: unUUID('S'),
      idUtilisateur: unUUID('U'),
      dossier: unDossier(referentiel).quiEstComplet().quiEstActif().construis(),
    });

    expect(evenementRecu!.donnees.dureeHomologationMois).toBe(12);
  });

  it("consigne l'utilisateur à l'origine de l'homologation", async () => {
    let evenementRecu: EvenementJournal;
    adaptateurJournal.consigneEvenement = async (evenement) => {
      evenementRecu = evenement;
    };

    await consigneNouvelleHomologationCreeeDansJournal({
      adaptateurJournal,
      referentiel,
    })({
      idService: unUUID('S'),
      idUtilisateur: unUUID('U'),
      dossier: unDossier(referentiel).quiEstComplet().quiEstActif().construis(),
    });

    expect(evenementRecu!.donnees.idUtilisateur).toBeDefined();
  });

  it('peut consigner un événement de "nouvelle homologation `importee`"', async () => {
    let evenementRecu: EvenementJournal;
    adaptateurJournal.consigneEvenement = async (evenement) => {
      evenementRecu = evenement;
    };

    await consigneNouvelleHomologationCreeeDansJournal({
      adaptateurJournal,
      referentiel,
    })({
      idService: unUUID('S'),
      idUtilisateur: unUUID('U'),
      dossier: unDossier(referentiel).quiEstComplet().quiEstActif().construis(),
      importe: true,
    });

    expect(evenementRecu!.type).toBe('NOUVELLE_HOMOLOGATION_CREEE');
    expect(evenementRecu!.donnees.importe).toBe(true);
  });

  it('peut consigner un événement de "nouvelle homologation `refusee`"', async () => {
    let evenementRecu: EvenementJournal;
    adaptateurJournal.consigneEvenement = async (evenement) => {
      evenementRecu = evenement;
    };

    await consigneNouvelleHomologationCreeeDansJournal({
      adaptateurJournal,
      referentiel,
    })({
      idService: unUUID('S'),
      idUtilisateur: unUUID('U'),
      dossier: unDossier(referentiel).quiEstRefuse('2026-04-29').construis(),
    });

    expect(evenementRecu!.type).toBe('NOUVELLE_HOMOLOGATION_CREEE');
    expect(evenementRecu!.donnees.dateHomologation).toBe('2026-04-29');
    expect(evenementRecu!.donnees.refusee).toBe(true);
  });
});
