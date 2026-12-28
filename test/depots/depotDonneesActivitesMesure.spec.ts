import { unePersistanceMemoire } from '../constructeurs/constructeurAdaptateurPersistanceMemoire.js';
import * as DepotDonneesActivitesMesure from '../../src/depots/depotDonneesActivitesMesure.js';
import ActiviteMesure, {
  DonneesCreationActiviteMesure,
  TypeActiviteMesure,
} from '../../src/modeles/activiteMesure.js';
import { PersistanceActiviteMesure } from '../../src/depots/depotDonneesActivitesMesure.js';
import { unUUID } from '../constructeurs/UUID.js';
import { SimulationMigrationReferentiel } from '../../src/moteurRegles/simulationMigration/simulationMigrationReferentiel.ts';
import BusEvenements from '../../src/bus/busEvenements.js';
import { fabriqueBusPourLesTests } from '../bus/aides/busPourLesTests.js';
import { EvenementActiviteMesureAjoutee } from '../../src/bus/evenementActiviteMesureAjoutee.ts';

describe('Le dépôt de données des activités de mesure', () => {
  let adaptateurPersistance: PersistanceActiviteMesure;
  let busEvenements: ReturnType<typeof fabriqueBusPourLesTests>;

  const depot = () =>
    DepotDonneesActivitesMesure.creeDepot({
      adaptateurPersistance,
      busEvenements: busEvenements as unknown as BusEvenements,
    });

  describe('sur ajout d’une activité', () => {
    const activite: DonneesCreationActiviteMesure = {
      idService: unUUID('1'),
      idActeur: unUUID('A'),
      type: 'miseAJourStatut',
      typeMesure: 'generale',
      details: { nouveauStatut: 'fait' },
      idMesure: 'audit',
    };

    beforeEach(() => {
      busEvenements = fabriqueBusPourLesTests();
      adaptateurPersistance = unePersistanceMemoire().construis();
    });

    it("ajoute l'activité", async () => {
      let activiteAjouteeAPersistance = false;
      let idServiceActivite;
      let idActeurActivite;
      let idMesureActivite;
      let typeActivite;
      let typeMesureActivite;
      let detailsActivite;
      let dateActivite;
      adaptateurPersistance.ajouteActiviteMesure = async (
        idActeur,
        idService,
        idMesure,
        type,
        typeMesure,
        details,
        date
      ) => {
        activiteAjouteeAPersistance = true;
        idServiceActivite = idService;
        idActeurActivite = idActeur;
        idMesureActivite = idMesure;
        typeActivite = type;
        typeMesureActivite = typeMesure;
        detailsActivite = details;
        dateActivite = date;
      };

      await depot().ajouteActiviteMesure(activite);

      expect(activiteAjouteeAPersistance).toBe(true);
      expect(idServiceActivite).toBe(unUUID('1'));
      expect(idActeurActivite).toBe(unUUID('A'));
      expect(idActeurActivite).toBe(unUUID('A'));
      expect(typeActivite).toBe('miseAJourStatut');
      expect(detailsActivite).toEqual({ nouveauStatut: 'fait' });
      expect(idMesureActivite).toEqual('audit');
      expect(typeMesureActivite).toEqual('generale');
      expect(dateActivite).toBeInstanceOf(Date);
    });

    it("publie un évènement d'activité ajoutée sur le bus", async () => {
      await depot().ajouteActiviteMesure(activite);

      expect(
        busEvenements.aRecuUnEvenement(EvenementActiviteMesureAjoutee)
      ).toBe(true);
      expect(
        busEvenements.recupereEvenement(EvenementActiviteMesureAjoutee)
      ).toEqual(
        new EvenementActiviteMesureAjoutee({
          ...activite,
          date: expect.any(Date),
        })
      );
    });
  });

  describe('sur lecture des activités', () => {
    it('lit les activités depuis la persistance', async () => {
      adaptateurPersistance = unePersistanceMemoire()
        .avecUneActiviteMesure({
          idService: unUUID('1'),
          idActeur: '',
          idMesure: unUUID('M'),
          date: '',
          type: 'ajoutPriorite',
        })
        .construis();

      const activites = await depot().lisActivitesMesure(
        unUUID('1'),
        unUUID('M')
      );

      expect(activites.length).toBe(1);
      expect(activites[0].type).toBe('ajoutPriorite');
    });

    it('lit uniquement les activités de la mesure et du service demandés', async () => {
      adaptateurPersistance = unePersistanceMemoire()
        .avecUneActiviteMesure({
          idService: unUUID('2'),
          idMesure: 'intrusion',
        })
        .avecUneActiviteMesure({ idService: unUUID('3'), idMesure: 'audit' })
        .construis();

      const activites = await depot().lisActivitesMesure(unUUID('2'), 'audit');

      expect(activites.length).toBe(0);
    });

    it('convertit la date en objet', async () => {
      adaptateurPersistance = unePersistanceMemoire()
        .avecUneActiviteMesure({
          idService: unUUID('2'),
          idMesure: 'audit',
          date: '2024-08-30 14:17:14.051990 +00:00',
        })
        .construis();

      const activites = await depot().lisActivitesMesure(unUUID('2'), 'audit');

      expect(activites[0].date).toBeTypeOf('object');
      expect(activites[0].date.getTime()).toBe(
        new Date('2024-08-30T14:17:14.051990Z').getTime()
      );
    });

    it('tri les activités par date', async () => {
      adaptateurPersistance = unePersistanceMemoire()
        .avecUneActiviteMesure({
          idService: unUUID('1'),
          idMesure: unUUID('M'),
          date: '2024-09-02 07:30:59.983586 +00:00',
          type: 'ajoutStatut',
        })
        .avecUneActiviteMesure({
          idService: unUUID('1'),
          idMesure: unUUID('M'),
          date: '2024-09-03 07:30:59.983586 +00:00',
          type: 'ajoutPriorite',
        })
        .construis();

      const activites = await depot().lisActivitesMesure(
        unUUID('1'),
        unUUID('M')
      );

      expect(activites[0].type).toBe('ajoutPriorite');
      expect(activites[1].type).toBe('ajoutStatut');
    });
  });

  describe("sur lecture des activités de toutes les mesures d'un service", () => {
    it('lit les activités du service demandé, de la plus récente à la plus ancienne, avec leur date en objet', async () => {
      adaptateurPersistance = unePersistanceMemoire()
        .avecUneActiviteMesure({
          idService: unUUID('1'),
          idMesure: 'audit',
          date: '2024-09-02T07:30:00Z',
        })
        .avecUneActiviteMesure({
          idService: unUUID('1'),
          idMesure: 'intrusion',
          date: '2024-09-03T07:30:00Z',
        })
        .avecUneActiviteMesure({
          idService: unUUID('2'),
          idMesure: 'audit',
          date: '2024-09-04T07:30:00Z',
        })
        .construis();

      const activites = await depot().lisActivitesDuService(unUUID('1'));

      expect(activites.map(({ idMesure, date }) => [idMesure, date])).toEqual([
        ['intrusion', new Date('2024-09-03T07:30:00Z')],
        ['audit', new Date('2024-09-02T07:30:00Z')],
      ]);
    });
  });

  describe("sur demande de migration des activites d'un service", () => {
    const idService = unUUID('s');
    const idMesure = unUUID('m');
    const idMesureV2 = unUUID('2');
    let simulation: SimulationMigrationReferentiel;

    beforeEach(() => {
      const donneesActiviteMesure = {
        idService,
        idActeur: unUUID('a'),
        typeMesure: 'generale' as 'generale' | 'specifique',
        type: 'ajoutPriorite' as TypeActiviteMesure,
        details: {},
        date: new Date(),
      };

      simulation = {
        idService: () => idService,
        activitesMesures: () => [
          new ActiviteMesure({
            ...donneesActiviteMesure,
            idMesure: idMesureV2,
          }),
        ],
      } as unknown as SimulationMigrationReferentiel;

      adaptateurPersistance = unePersistanceMemoire()
        .avecUneActiviteMesure({
          ...donneesActiviteMesure,
          idMesure,
        })
        .construis();
    });

    it('transforme les activités pour utiliser les identifiants V2 équivalents', async () => {
      await depot().migreActivitesMesuresVersV2(simulation);

      const activitesMesureV2 = await depot().lisActivitesMesure(
        idService,
        idMesureV2
      );
      expect(activitesMesureV2[0].idMesure).toBe(idMesureV2);
    });

    it('supprime les activités v1', async () => {
      await depot().migreActivitesMesuresVersV2(simulation);

      const activitesMesureSupprimee = await depot().lisActivitesMesure(
        idService,
        idMesure
      );
      expect(activitesMesureSupprimee).toHaveLength(0);
    });
  });
});
