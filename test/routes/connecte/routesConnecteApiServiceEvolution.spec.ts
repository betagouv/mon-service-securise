import testeurMSS from '../testeurMSS.js';
import { unService } from '../../constructeurs/constructeurService.js';
import { unUUID } from '../../constructeurs/UUID.ts';
import {
  Permissions,
  Rubriques,
} from '../../../src/modeles/autorisations/gestionDroits.ts';
import {
  StatistiquesDUneCategorie,
  StatistiquesMesures,
} from '../../../src/modeles/statistiquesMesures.ts';
import { DonneesIndiceCyber } from '../../../src/modeles/indiceCyber.type.ts';

const { LECTURE } = Permissions;
const { DECRIRE, SECURISER, HOMOLOGUER, RISQUES, CONTACTS } = Rubriques;

describe('Le serveur MSS des routes privées /api/service/:id/evolution', () => {
  const testeur = testeurMSS();
  const idService = unUUID('1');
  const url = `/api/service/${idService}/evolution`;

  const unIndiceCyber = (total: number) => ({ total }) as DonneesIndiceCyber;

  const desStatuts = (fait: number): StatistiquesDUneCategorie => ({
    fait,
    enCours: 0,
    nonFait: 0,
    aLancer: 0,
    sansStatut: 0,
  });

  const leService = () => {
    const service = unService().avecId(idService).construis();
    service.indiceCyber = () => unIndiceCyber(4);
    service.indiceCyberPersonnalise = () => unIndiceCyber(4.5);
    service.statistiquesMesuresGeneralesEtSpecifiques = () =>
      ({ totauxParCategorie: () => desStatuts(4) }) as StatistiquesMesures;
    return service;
  };

  const initialiseAvecFeatureFlag = (avecEvolutionService: boolean) =>
    testeur.middleware().reinitialise({
      idUtilisateur: unUUID('U'),
      serviceARenvoyer: leService(),
      featureFlags: { avecEvolutionService },
    });

  beforeEach(async () => {
    await testeur.initialise();
    testeur.adaptateurHorloge().maintenant = () => new Date('2026-02-15');
    testeur.depotDonnees().lisEvolutionsIndiceCyber = async () => [
      {
        date: new Date('2026-01-10'),
        indiceCyber: unIndiceCyber(1),
        indiceCyberPersonnalise: unIndiceCyber(1.5),
        mesuresParStatut: desStatuts(1),
      },
    ];
    initialiseAvecFeatureFlag(true);
  });

  it("répond 404 quand le feature flag de l'évolution est désactivé", async () => {
    initialiseAvecFeatureFlag(false);

    const reponse = await testeur.get(url);

    expect(reponse.status).toBe(404);
  });

  it('exige la lecture sur toutes les rubriques du service', async () => {
    await testeur.middleware().verifieRechercheService(
      [
        { niveau: LECTURE, rubrique: DECRIRE },
        { niveau: LECTURE, rubrique: SECURISER },
        { niveau: LECTURE, rubrique: HOMOLOGUER },
        { niveau: LECTURE, rubrique: RISQUES },
        { niveau: LECTURE, rubrique: CONTACTS },
      ],
      testeur.app(),
      url
    );
  });

  it("renvoie l'évolution mensuelle de l'indice cyber du service, les débuts de période et les situations à comparer", async () => {
    const reponse = await testeur.get(url);

    expect(reponse.status).toBe(200);
    expect(reponse.body).toEqual({
      jalons: { creation: '2026-01-10' },
      situations: {
        actuelle: {
          date: '2026-02-15',
          indiceCyber: 4,
          indiceCyberPersonnalise: 4.5,
          statuts: desStatuts(4),
          mesuresP1NonFaites: 0,
          mesuresEcheanceDepassee: 0,
        },
        parJalon: {
          creation: {
            date: '2026-01-10',
            indiceCyber: 1,
            indiceCyberPersonnalise: 1.5,
            statuts: desStatuts(1),
            mesuresP1NonFaites: 0,
            mesuresEcheanceDepassee: 0,
          },
        },
      },
      indiceCyber: [
        { mois: '2026-01', indiceCyber: 1, indiceCyberPersonnalise: 1.5 },
        { mois: '2026-02', indiceCyber: 4, indiceCyberPersonnalise: 4.5 },
      ],
    });
  });

  describe('quand requête GET sur /api/service/:id/evolution/activites', () => {
    const urlActivites = `${url}/activites`;

    it("répond 404 quand le feature flag de l'évolution est désactivé", async () => {
      initialiseAvecFeatureFlag(false);

      const reponse = await testeur.get(urlActivites);

      expect(reponse.status).toBe(404);
    });

    it('exige la lecture sur toutes les rubriques du service', async () => {
      await testeur.middleware().verifieRechercheService(
        [
          { niveau: LECTURE, rubrique: DECRIRE },
          { niveau: LECTURE, rubrique: SECURISER },
          { niveau: LECTURE, rubrique: HOMOLOGUER },
          { niveau: LECTURE, rubrique: RISQUES },
          { niveau: LECTURE, rubrique: CONTACTS },
        ],
        testeur.app(),
        urlActivites
      );
    });

    it('lit les évènements du service dans le journal', async () => {
      testeur.adaptateurJournalMSS().evenementsDuService = async (
        idServiceHache: string
      ) =>
        idServiceHache === `${idService}-haché256`
          ? [
              {
                type: 'COLLABORATIF_SERVICE_MODIFIE',
                date: new Date('2026-01-01'),
                donnees: { autorisations: [] },
              },
              {
                type: 'COLLABORATIF_SERVICE_MODIFIE',
                date: new Date('2026-01-02'),
                donnees: {
                  autorisations: [{ idUtilisateur: 'X', droit: 'LECTURE' }],
                },
              },
            ]
          : [];

      const reponse = await testeur.get(urlActivites);

      expect(reponse.body).toEqual([
        {
          categorie: 'contributeurs',
          date: '2026-01-02T00:00:00.000Z',
          apres: 'LECTURE',
        },
      ]);
    });

    it("renvoie le fil d'activité du service", async () => {
      testeur.depotDonnees().lisActivitesDuService = async () => [
        {
          idActeur: unUUID('A'),
          idService,
          idMesure: unUUID('M'),
          type: 'ajoutStatut',
          typeMesure: 'specifique',
          details: { nouvelleValeur: 'fait' },
          date: new Date('2026-02-01'),
        },
      ];

      const reponse = await testeur.get(urlActivites);

      expect(reponse.status).toBe(200);
      expect(reponse.body).toEqual([
        {
          categorie: 'mesures',
          date: '2026-02-01T00:00:00.000Z',
          idMesure: unUUID('M'),
          propriete: 'statut',
          apres: 'fait',
        },
      ]);
    });
  });
});
