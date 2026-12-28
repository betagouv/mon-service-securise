import expect from 'expect.js';
import * as AdaptateurJournalMSSMemoire from '../../../src/adaptateurs/adaptateurJournalMSSMemoire.js';
import { unService } from '../../constructeurs/constructeurService.js';
import { consigneRisquesDansJournal } from '../../../src/bus/abonnements/consigneRisquesDansJournal.js';

describe("L'abonnement qui consigne les risques dans le journal MSS", () => {
  let adaptateurJournal;

  beforeEach(() => {
    adaptateurJournal = AdaptateurJournalMSSMemoire.nouvelAdaptateur();
  });

  it('consigne un événement de changement des risques du service', async () => {
    let evenementRecu = {};
    adaptateurJournal.consigneEvenement = async (evenement) => {
      evenementRecu = evenement;
    };

    await consigneRisquesDansJournal({
      adaptateurJournal,
    })({
      service: unService().construis(),
    });

    expect(evenementRecu.type).to.equal('RISQUES_SERVICE_MODIFIES');
    expect(evenementRecu.donnees).to.eql({
      idService: evenementRecu.donnees.idService,
      risquesGeneraux: [],
      risquesSpecifiques: [],
    });
  });

  it("consigne l'utilisateur à l'origine de la modification", async () => {
    let evenementRecu = {};
    adaptateurJournal.consigneEvenement = async (evenement) => {
      evenementRecu = evenement;
    };

    await consigneRisquesDansJournal({
      adaptateurJournal,
    })({
      service: unService().construis(),
      idUtilisateur: 'U1',
    });

    expect(evenementRecu.donnees.idUtilisateur).to.be.ok();
  });

  it("lève une exception s'il ne reçoit pas de service", async () => {
    try {
      await consigneRisquesDansJournal({
        adaptateurJournal,
      })({
        service: null,
      });
      expect().fail("L'instanciation aurait dû lever une exception.");
    } catch (e) {
      expect(e.message).to.be(
        'Impossible de consigner les risques dans le journal MSS sans avoir le service en paramètre.'
      );
    }
  });
});
