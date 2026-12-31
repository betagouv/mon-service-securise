import { ConsigneurJournal } from '../../../src/bus/abonnements/consigneurJournal.js';
import {
  AdaptateurJournalMSS,
  EvenementJournal,
} from '../../../src/adaptateurs/adaptateurJournalMSS.interface.js';

describe('Le consigneur dans le journal MSS', () => {
  type EvenementDuBus = {
    idService?: string | null;
    nombreMesures?: number;
    avecMFA?: boolean;
  };

  const date = new Date('2026-12-31');

  let evenementsConsignes: EvenementJournal[];
  let adaptateurJournal: AdaptateurJournalMSS;

  beforeEach(() => {
    evenementsConsignes = [];
    adaptateurJournal = {
      consigneEvenement: async (evenement: EvenementJournal) => {
        evenementsConsignes.push(evenement);
      },
    } as AdaptateurJournalMSS;
  });

  const consigneur = (gardes: Array<keyof EvenementDuBus>) =>
    new ConsigneurJournal({
      gardes,
      traduis: (evenement: EvenementDuBus) => ({
        toJSON: () => ({ type: 'SERVICE_TESTE', donnees: evenement, date }),
      }),
    });

  it("consigne la traduction de l'évènement du bus", async () => {
    const { consigne } = consigneur(['idService']);

    await consigne({ adaptateurJournal })({ idService: 'S1' });

    expect(evenementsConsignes).toEqual([
      { type: 'SERVICE_TESTE', donnees: { idService: 'S1' }, date },
    ]);
  });

  it('transmet les dépendances à la traduction', async () => {
    type DependancesAvecDuree = {
      adaptateurJournal: AdaptateurJournalMSS;
      dureeEnMois: number;
    };
    const { consigne } = new ConsigneurJournal({
      gardes: ['idService'],
      traduis: (
        { idService }: EvenementDuBus,
        { dureeEnMois }: DependancesAvecDuree
      ) => ({
        toJSON: () => ({
          type: 'SERVICE_TESTE',
          donnees: { idService, dureeEnMois },
          date,
        }),
      }),
    });

    await consigne({ adaptateurJournal, dureeEnMois: 12 })({ idService: 'S1' });

    expect(evenementsConsignes[0].donnees).toEqual({
      idService: 'S1',
      dureeEnMois: 12,
    });
  });

  it.each([{ idService: undefined }, { idService: null }, {}])(
    "lève une exception, sans rien consigner, s'il manque une propriété gardée : %j",
    async (evenementIncomplet) => {
      const { consigne } = consigneur(['idService']);

      await expect(
        consigne({ adaptateurJournal })(evenementIncomplet)
      ).rejects.toThrow(
        'Impossible de consigner dans le journal MSS sans avoir `idService`.'
      );
      expect(evenementsConsignes).toEqual([]);
    }
  );

  it('vérifie toutes les gardes', async () => {
    const { consigne } = consigneur(['idService', 'nombreMesures']);

    await expect(
      consigne({ adaptateurJournal })({ idService: 'S1' })
    ).rejects.toThrow('sans avoir `nombreMesures`');
  });

  it("vérifie les gardes avant de traduire l'évènement", async () => {
    const { consigne } = new ConsigneurJournal({
      gardes: ['idService'],
      traduis: () => {
        throw new Error('La traduction ne devrait pas être appelée');
      },
    });

    await expect(
      consigne({ adaptateurJournal })({ idService: undefined })
    ).rejects.toThrow('sans avoir `idService`');
  });

  it('accepte les valeurs `false` et `0`', async () => {
    const { consigne } = consigneur(['avecMFA', 'nombreMesures']);

    await consigne({ adaptateurJournal })({ avecMFA: false, nombreMesures: 0 });

    expect(evenementsConsignes).toHaveLength(1);
  });

  it('ne consigne rien si la traduction échoue', async () => {
    const { consigne } = new ConsigneurJournal({
      gardes: [],
      traduis: () => {
        throw new Error('Traduction impossible');
      },
    });

    await expect(consigne({ adaptateurJournal })({})).rejects.toThrow(
      'Traduction impossible'
    );
    expect(evenementsConsignes).toEqual([]);
  });
});
