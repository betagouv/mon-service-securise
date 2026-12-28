import expect from 'expect.js';
import * as AdaptateurJournalMSSMemoire from '../../../src/adaptateurs/adaptateurJournalMSSMemoire.js';
import { unService } from '../../constructeurs/constructeurService.js';
import { unUtilisateur } from '../../constructeurs/constructeurUtilisateur.js';
import { consigneCompletudeDansJournal } from '../../../src/bus/abonnements/consigneCompletudeDansJournal.js';

describe("L'abonnement qui consigne la complétude dans le journal MSS", () => {
  let adaptateurJournal;

  beforeEach(() => {
    adaptateurJournal = AdaptateurJournalMSSMemoire.nouvelAdaptateur();
  });

  it('consigne un événement de changement de complétude du service', async () => {
    let evenementRecu = {};
    adaptateurJournal.consigneEvenement = async (evenement) => {
      evenementRecu = evenement;
    };

    await consigneCompletudeDansJournal({
      adaptateurJournal,
    })({
      service: unService().construis(),
    });

    expect(evenementRecu.type).to.equal('COMPLETUDE_SERVICE_MODIFIEE');
  });

  it("consigne l'utilisateur à l'origine de la modification", async () => {
    let evenementRecu = {};
    adaptateurJournal.consigneEvenement = async (evenement) => {
      evenementRecu = evenement;
    };

    await consigneCompletudeDansJournal({
      adaptateurJournal,
    })({
      service: unService().construis(),
      utilisateur: unUtilisateur().avecId('U1').construis(),
    });

    expect(evenementRecu.donnees.idUtilisateur).to.be.ok();
  });

  it("lève une exception s'il ne reçoit pas de service", async () => {
    try {
      await consigneCompletudeDansJournal({
        adaptateurJournal,
      })({
        service: null,
      });
      expect().fail("L'instanciation aurait dû lever une exception.");
    } catch (e) {
      expect(e.message).to.be(
        'Impossible de consigner la complétude dans le journal MSS sans avoir le service en paramètre.'
      );
    }
  });
});
