import * as JournalMemoire from '../../../src/adaptateurs/adaptateurJournalMSSMemoire.js';
import {
  AdaptateurJournalMSS,
  EvenementJournal,
} from '../../../src/adaptateurs/adaptateurJournalMSS.interface.ts';
import {
  consigneTagMesureAjouteDansJournal,
  consigneTagMesureRetireDansJournal,
} from '../../../src/bus/abonnements/consigneTagMesureModifieDansJournal.ts';
import { EvenementTagMesureAjoute } from '../../../src/bus/evenementTagMesureAjoute.ts';
import { EvenementTagMesureRetire } from '../../../src/bus/evenementTagMesureRetire.ts';
import { unUUID } from '../../constructeurs/UUID.ts';
import { fabriqueAdaptateurChiffrement } from '../../../src/adaptateurs/fabriqueAdaptateurChiffrement.js';

describe("Les abonnements qui consignent la modification d'un tag de mesure dans le journal MSS", () => {
  const hache = fabriqueAdaptateurChiffrement().hacheSha256;
  let adaptateurJournal: AdaptateurJournalMSS;
  let evenementRecu: EvenementJournal | undefined;

  beforeEach(() => {
    adaptateurJournal = JournalMemoire.nouvelAdaptateur();
    evenementRecu = undefined;
    adaptateurJournal.consigneEvenement = async (evenement) => {
      evenementRecu = evenement;
    };
  });

  const donnees = { idService: unUUID('S'), idMesure: 'RECENSEMENT.1' };

  it("consignent l'ajout d'un tag", async () => {
    await consigneTagMesureAjouteDansJournal({ adaptateurJournal })(
      new EvenementTagMesureAjoute(donnees)
    );

    expect(evenementRecu!.type).toEqual('TAG_MESURE_MODIFIE');
    expect(evenementRecu!.donnees).toEqual({
      idService: hache(unUUID('S')),
      idMesure: hache('RECENSEMENT.1'),
      action: 'ajout',
    });
  });

  it("consignent le retrait d'un tag", async () => {
    await consigneTagMesureRetireDansJournal({ adaptateurJournal })(
      new EvenementTagMesureRetire(donnees)
    );

    expect(evenementRecu!.type).toEqual('TAG_MESURE_MODIFIE');
    expect(evenementRecu!.donnees).toEqual({
      idService: hache(unUUID('S')),
      idMesure: hache('RECENSEMENT.1'),
      action: 'retrait',
    });
  });
});
