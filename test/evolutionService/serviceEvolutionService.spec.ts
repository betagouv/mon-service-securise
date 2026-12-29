import { ServiceEvolutionService } from '../../src/evolutionService/serviceEvolutionService.ts';
import { DepotDonnees } from '../../src/depotDonnees.interface.ts';
import { DonneesIndiceCyber } from '../../src/modeles/indiceCyber.type.ts';
import { PointEvolutionIndiceCyber } from '../../src/modeles/evolutionIndiceCyber.types.ts';
import {
  StatistiquesDUneCategorie,
  StatistiquesMesures,
} from '../../src/modeles/statistiquesMesures.ts';
import { DonneesDossier } from '../../src/modeles/dossier.ts';
import { creeReferentiel } from '../../src/referentiel.ts';
import { UUID } from '../../src/typesBasiques.ts';
import Mesures from '../../src/modeles/mesures.ts';
import { DonneesMesureSpecifique } from '../../src/modeles/mesureSpecifique.ts';
import ActiviteMesure, {
  IdMesure,
  TypeActiviteMesure,
} from '../../src/modeles/activiteMesure.ts';
import {
  mesuresGeneralesDeTest,
  mesuresPersonnaliseesDeTest,
  mesuresSpecifiquesDeTest,
} from '../constructeurs/mesuresDeTest.ts';
import { depotVide } from '../depots/depotVide.js';
import { unService } from '../constructeurs/constructeurService.js';
import { unDossier } from '../constructeurs/constructeurDossier.ts';
import { unUUID } from '../constructeurs/UUID.ts';

describe("Le service d'évolution d'un service", () => {
  const idService = unUUID('1');
  let depotDonnees: DepotDonnees;
  let historique: PointEvolutionIndiceCyber[];
  let idServiceLu: UUID | undefined;

  const unIndiceCyber = (total: number) => ({ total }) as DonneesIndiceCyber;

  const desStatuts = (fait: number): StatistiquesDUneCategorie => ({
    fait,
    enCours: 0,
    nonFait: 0,
    aLancer: 0,
    sansStatut: 0,
  });

  const unPoint = (
    date: string,
    indiceCyber: number,
    indiceCyberPersonnalise: number,
    mesuresParStatut = desStatuts(0)
  ): PointEvolutionIndiceCyber => ({
    date: new Date(date),
    indiceCyber: unIndiceCyber(indiceCyber),
    indiceCyberPersonnalise: unIndiceCyber(indiceCyberPersonnalise),
    mesuresParStatut,
  });

  const leServiceAvecIndicesActuels = (
    indiceCyber: number,
    indiceCyberPersonnalise: number
  ) => {
    const service = unService().avecId(idService).construis();
    service.indiceCyber = () => unIndiceCyber(indiceCyber);
    service.indiceCyberPersonnalise = () =>
      unIndiceCyber(indiceCyberPersonnalise);
    return service;
  };

  const evolutionLe = async (maintenant: string) => {
    const { indiceCyber } = await new ServiceEvolutionService({
      depotDonnees,
      adaptateurHorloge: { maintenant: () => new Date(maintenant) },
    }).evolution(leServiceAvecIndicesActuels(4, 4.5));
    return indiceCyber;
  };

  beforeEach(async () => {
    historique = [];
    idServiceLu = undefined;
    depotDonnees = await depotVide();
    depotDonnees.lisEvolutionsIndiceCyber = async (id: UUID) => {
      idServiceLu = id;
      return historique;
    };
    depotDonnees.lisActivitesDuService = async () => [];
  });

  describe("concernant l'indice cyber", () => {
    it("lit l'historique du service demandé", async () => {
      await evolutionLe('2026-03-15');

      expect(idServiceLu).toBe(idService);
    });

    it("fournit un point par mois, le dernier étant l'indice actuel du service", async () => {
      historique = [
        unPoint('2026-01-10', 1, 1.5),
        unPoint('2026-02-10', 2, 2.5),
      ];

      const evolution = await evolutionLe('2026-03-15');

      expect(evolution).toEqual([
        { mois: '2026-01', indiceCyber: 1, indiceCyberPersonnalise: 1.5 },
        { mois: '2026-02', indiceCyber: 2, indiceCyberPersonnalise: 2.5 },
        { mois: '2026-03', indiceCyber: 4, indiceCyberPersonnalise: 4.5 },
      ]);
    });

    it('retient la dernière valeur connue de chaque mois', async () => {
      historique = [
        unPoint('2026-01-10', 1, 1.5),
        unPoint('2026-01-31T23:59:59Z', 3, 3.5),
      ];

      const [janvier] = await evolutionLe('2026-02-15');

      expect(janvier).toEqual({
        mois: '2026-01',
        indiceCyber: 3,
        indiceCyberPersonnalise: 3.5,
      });
    });

    it("reporte la dernière valeur connue sur les mois sans changement, même d'une année à l'autre", async () => {
      historique = [unPoint('2025-11-10', 1, 1.5)];

      const evolution = await evolutionLe('2026-02-15');

      expect(evolution).toEqual([
        { mois: '2025-11', indiceCyber: 1, indiceCyberPersonnalise: 1.5 },
        { mois: '2025-12', indiceCyber: 1, indiceCyberPersonnalise: 1.5 },
        { mois: '2026-01', indiceCyber: 1, indiceCyberPersonnalise: 1.5 },
        { mois: '2026-02', indiceCyber: 4, indiceCyberPersonnalise: 4.5 },
      ]);
    });

    it("retient l'indice actuel plutôt que l'historique pour le mois en cours", async () => {
      historique = [unPoint('2026-03-10', 1, 1.5)];

      const evolution = await evolutionLe('2026-03-15');

      expect(evolution).toEqual([
        { mois: '2026-03', indiceCyber: 4, indiceCyberPersonnalise: 4.5 },
      ]);
    });

    it("se limite à l'indice actuel si le service n'a pas d'historique", async () => {
      const evolution = await evolutionLe('2026-03-15');

      expect(evolution).toEqual([
        { mois: '2026-03', indiceCyber: 4, indiceCyberPersonnalise: 4.5 },
      ]);
    });
  });

  describe('concernant les jalons', () => {
    const referentiel = creeReferentiel();

    const unDossierHomologueLe = (date: string) =>
      unDossier(referentiel).quiEstComplet().avecDecision(date, 'unAn');

    const jalonsLe = async (
      maintenant: string,
      dossiers: Partial<DonneesDossier>[] = []
    ) => {
      const service = unService(referentiel)
        .avecId(idService)
        .avecDossiers(dossiers)
        .construis();
      const { jalons } = await new ServiceEvolutionService({
        depotDonnees,
        adaptateurHorloge: { maintenant: () => new Date(maintenant) },
      }).evolution(service);
      return jalons;
    };

    it('fait débuter la création au premier indice connu', async () => {
      historique = [
        unPoint('2026-01-10', 1, 1.5),
        unPoint('2026-02-10', 2, 2.5),
      ];

      const { creation } = await jalonsLe('2026-03-15');

      expect(creation).toBe('2026-01-10');
    });

    it("fait débuter la création à la date du jour si le service n'a pas d'historique", async () => {
      const { creation } = await jalonsLe('2026-03-15');

      expect(creation).toBe('2026-03-15');
    });

    it("fournit la date d'homologation du dossier actif", async () => {
      const { derniereHomologation } = await jalonsLe('2026-03-15', [
        unDossierHomologueLe('2026-02-01').donnees,
      ]);

      expect(derniereHomologation).toBe('2026-02-01');
    });

    it("fournit la date d'homologation même si elle a expiré", async () => {
      const { derniereHomologation } = await jalonsLe('2026-03-15', [
        unDossierHomologueLe('2024-02-01').donnees,
      ]);

      expect(derniereHomologation).toBe('2024-02-01');
    });

    it("ne fournit pas de date d'homologation si aucun dossier n'est actif", async () => {
      const { derniereHomologation } = await jalonsLe('2026-03-15', [
        unDossierHomologueLe('2026-02-01').quiEstNonFinalise().donnees,
      ]);

      expect(derniereHomologation).toBeUndefined();
    });

    it("ne fournit pas une date d'homologation dans le futur", async () => {
      const { derniereHomologation } = await jalonsLe('2026-03-15', [
        unDossierHomologueLe('2026-04-01').donnees,
      ]);

      expect(derniereHomologation).toBeUndefined();
    });
  });

  it("signale l'homologation à renouveler", async () => {
    const referentiel = creeReferentiel();
    const service = unService(referentiel)
      .avecId(idService)
      .avecDossiers([
        unDossier(referentiel).quiEstComplet().quiEstExpire().donnees,
      ])
      .construis();

    const evolution = await new ServiceEvolutionService({
      depotDonnees,
      adaptateurHorloge: { maintenant: () => new Date() },
    }).evolution(service);

    expect(evolution.homologationARenouveler?.statut).toBe('expiree');
  });

  describe('concernant la situation du service', () => {
    const referentiel = creeReferentiel();
    const statutsActuels = desStatuts(9);
    const situationActuelle = {
      date: '2026-03-15',
      indiceCyber: 4,
      indiceCyberPersonnalise: 4.5,
      statuts: statutsActuels,
      mesuresP1NonFaites: 0,
      mesuresEcheanceDepassee: 0,
    };

    const situations = async (dateHomologation?: string) => {
      const service = unService(referentiel)
        .avecId(idService)
        .avecDossiers(
          dateHomologation
            ? [
                unDossier(referentiel)
                  .quiEstComplet()
                  .avecDecision(dateHomologation, 'unAn').donnees,
              ]
            : []
        )
        .construis();
      service.indiceCyber = () => unIndiceCyber(4);
      service.indiceCyberPersonnalise = () => unIndiceCyber(4.5);
      service.statistiquesMesuresGeneralesEtSpecifiques = (
        exclueMesuresNonPrisesEnCompte: boolean
      ) =>
        ({
          totauxParCategorie: () =>
            exclueMesuresNonPrisesEnCompte ? desStatuts(0) : statutsActuels,
        }) as StatistiquesMesures;

      const evolution = await new ServiceEvolutionService({
        depotDonnees,
        adaptateurHorloge: { maintenant: () => new Date('2026-03-15') },
      }).evolution(service);
      return evolution.situations;
    };

    beforeEach(() => {
      historique = [
        unPoint('2026-01-10T10:00:00Z', 1, 1.5, desStatuts(1)),
        unPoint('2026-02-10T10:00:00Z', 2, 2.5, desStatuts(2)),
        unPoint('2026-03-10T10:00:00Z', 3, 3.5, desStatuts(3)),
      ];
    });

    it('fournit la situation actuelle, mesures non prises en compte incluses', async () => {
      const { actuelle } = await situations();

      expect(actuelle).toEqual(situationActuelle);
    });

    it('fait débuter la création à la première situation connue', async () => {
      const { parJalon } = await situations();

      expect(parJalon).toEqual({
        creation: {
          date: '2026-01-10',
          indiceCyber: 1,
          indiceCyberPersonnalise: 1.5,
          statuts: desStatuts(1),
          mesuresP1NonFaites: 0,
          mesuresEcheanceDepassee: 0,
        },
      });
    });

    it("retient la dernière situation connue le jour de l'homologation", async () => {
      const { parJalon } = await situations('2026-02-20');

      expect(parJalon.derniereHomologation).toEqual({
        date: '2026-02-20',
        indiceCyber: 2,
        indiceCyberPersonnalise: 2.5,
        statuts: desStatuts(2),
        mesuresP1NonFaites: 0,
        mesuresEcheanceDepassee: 0,
      });
    });

    it("inclut les changements survenus le jour même de l'homologation", async () => {
      const { parJalon } = await situations('2026-02-10');

      expect(parJalon.derniereHomologation?.statuts).toEqual(desStatuts(2));
    });

    it("retient la première situation connue, avec sa date, si l'homologation est antérieure à l'historique", async () => {
      const { parJalon } = await situations('2025-12-01');

      expect(parJalon.derniereHomologation).toEqual({
        date: '2026-01-10',
        indiceCyber: 1,
        indiceCyberPersonnalise: 1.5,
        statuts: desStatuts(1),
        mesuresP1NonFaites: 0,
        mesuresEcheanceDepassee: 0,
      });
    });

    it("retient la situation actuelle si le service n'a pas d'historique", async () => {
      historique = [];

      const { parJalon } = await situations('2026-02-20');

      expect(parJalon).toEqual({
        creation: situationActuelle,
        derniereHomologation: situationActuelle,
      });
    });
  });

  describe("concernant les mesures du plan d'action", () => {
    const referentiel = creeReferentiel();
    const idSpecifique = unUUID('S');

    let mesuresGenerales: Parameters<typeof mesuresGeneralesDeTest>[0];
    let mesuresSpecifiques: Array<Partial<DonneesMesureSpecifique>>;
    let activites: ActiviteMesure[];

    const uneActivite = (
      date: string,
      type: TypeActiviteMesure,
      details: Record<string, unknown>,
      idMesure: IdMesure = 'audit' as IdMesure
    ) =>
      new ActiviteMesure({
        idActeur: unUUID('A'),
        idService,
        idMesure,
        type,
        typeMesure: 'generale',
        details,
        date: new Date(date),
      });

    const lesMesuresDuPlanDAction = async () => {
      const service = unService(referentiel)
        .avecId(idService)
        .avecMesures(
          new Mesures(
            {
              mesuresGenerales: mesuresGeneralesDeTest(mesuresGenerales),
              mesuresSpecifiques: mesuresSpecifiquesDeTest(mesuresSpecifiques),
            },
            referentiel,
            mesuresPersonnaliseesDeTest({
              audit: { categorie: 'gouvernance' },
              exigencesSecurite: { categorie: 'defense' },
            })
          )
        )
        .construis();
      depotDonnees.lisActivitesDuService = async (id: UUID) =>
        id === idService ? activites : [];

      const { situations } = await new ServiceEvolutionService({
        depotDonnees,
        adaptateurHorloge: { maintenant: () => new Date('2026-03-15') },
      }).evolution(service);

      const { actuelle, parJalon } = situations;
      return { actuelle, creation: parJalon.creation };
    };

    beforeEach(() => {
      historique = [unPoint('2026-01-10T10:00:00Z', 1, 1.5)];
      mesuresGenerales = [];
      mesuresSpecifiques = [];
      activites = [];
    });

    it.each([
      { statut: 'aLancer', attendu: 1 },
      { statut: 'enCours', attendu: 1 },
      { statut: undefined, attendu: 1 },
      { statut: 'fait', attendu: 0 },
      { statut: 'nonFait', attendu: 0 },
    ])(
      'compte $attendu mesure P1 non faite pour le statut $statut',
      async ({ statut, attendu }) => {
        mesuresGenerales = [{ id: 'audit', statut: 'fait' }];
        mesuresSpecifiques = [
          {
            id: idSpecifique,
            description: 'une mesure',
            categorie: 'gouvernance',
            statut,
            priorite: 'p1',
          },
        ];

        const { actuelle } = await lesMesuresDuPlanDAction();

        expect(actuelle.mesuresP1NonFaites).toBe(attendu);
      }
    );

    it('ne compte que les mesures de priorité P1', async () => {
      mesuresGenerales = [
        { id: 'audit', statut: 'aLancer', priorite: 'p1' },
        { id: 'exigencesSecurite', statut: 'aLancer', priorite: 'p2' },
      ];

      const { actuelle } = await lesMesuresDuPlanDAction();

      expect(actuelle.mesuresP1NonFaites).toBe(1);
    });

    it.each([
      { statut: 'aLancer', echeance: '2026-03-14', attendu: 1 },
      { statut: 'enCours', echeance: '2026-03-14', attendu: 1 },
      { statut: 'fait', echeance: '2026-03-14', attendu: 0 },
      { statut: 'nonFait', echeance: '2026-03-14', attendu: 0 },
      { statut: 'aLancer', echeance: '2026-03-15', attendu: 0 },
      { statut: 'aLancer', echeance: undefined, attendu: 0 },
    ])(
      "compte $attendu échéance dépassée le 15/03 pour le statut $statut et l'échéance $echeance",
      async ({ statut, echeance, attendu }) => {
        mesuresGenerales = [{ id: 'audit', statut, echeance }];

        const { actuelle } = await lesMesuresDuPlanDAction();

        expect(actuelle.mesuresEcheanceDepassee).toBe(attendu);
      }
    );

    it('conserve en début de période les valeurs des mesures sans activité', async () => {
      mesuresGenerales = [
        {
          id: 'audit',
          statut: 'aLancer',
          priorite: 'p1',
          echeance: '2026-01-09',
        },
      ];

      const { creation } = await lesMesuresDuPlanDAction();

      expect(creation.mesuresP1NonFaites).toBe(1);
      expect(creation.mesuresEcheanceDepassee).toBe(1);
    });

    it("compare les échéances d'alors au début de la période", async () => {
      mesuresGenerales = [
        { id: 'audit', statut: 'aLancer', echeance: '2026-02-01' },
      ];

      const { creation, actuelle } = await lesMesuresDuPlanDAction();

      expect(creation.mesuresEcheanceDepassee).toBe(0);
      expect(actuelle.mesuresEcheanceDepassee).toBe(1);
    });

    it("retrouve l'ancienne valeur des propriétés modifiées pendant la période", async () => {
      mesuresGenerales = [
        {
          id: 'audit',
          statut: 'fait',
          priorite: 'p3',
          echeance: '2026-06-01',
        },
      ];
      activites = [
        uneActivite('2026-02-03', 'miseAJourEcheance', {
          ancienneValeur: '2026-01-05T00:00:00.000Z',
          nouvelleValeur: '2026-06-01T00:00:00.000Z',
        }),
        uneActivite('2026-02-02', 'miseAJourPriorite', {
          ancienneValeur: 'p1',
          nouvelleValeur: 'p3',
        }),
        uneActivite('2026-02-01', 'miseAJourStatut', {
          ancienneValeur: 'aLancer',
          nouvelleValeur: 'fait',
        }),
      ];

      const { creation, actuelle } = await lesMesuresDuPlanDAction();

      expect(creation.mesuresP1NonFaites).toBe(1);
      expect(creation.mesuresEcheanceDepassee).toBe(1);
      expect(actuelle.mesuresP1NonFaites).toBe(0);
      expect(actuelle.mesuresEcheanceDepassee).toBe(0);
    });

    it('remonte à la valeur la plus ancienne quand une propriété a changé plusieurs fois', async () => {
      mesuresGenerales = [{ id: 'audit', statut: 'aLancer', priorite: 'p3' }];
      activites = [
        uneActivite('2026-02-02', 'miseAJourPriorite', {
          ancienneValeur: 'p2',
          nouvelleValeur: 'p3',
        }),
        uneActivite('2026-02-01', 'miseAJourPriorite', {
          ancienneValeur: 'p1',
          nouvelleValeur: 'p2',
        }),
      ];

      const { creation } = await lesMesuresDuPlanDAction();

      expect(creation.mesuresP1NonFaites).toBe(1);
    });

    it("retrouve la valeur la plus ancienne quel que soit l'ordre des activités", async () => {
      mesuresGenerales = [{ id: 'audit', statut: 'aLancer', priorite: 'p3' }];
      activites = [
        uneActivite('2026-02-01', 'miseAJourPriorite', {
          ancienneValeur: 'p1',
          nouvelleValeur: 'p2',
        }),
        uneActivite('2026-02-02', 'miseAJourPriorite', {
          ancienneValeur: 'p2',
          nouvelleValeur: 'p3',
        }),
      ];

      const { creation } = await lesMesuresDuPlanDAction();

      expect(creation.mesuresP1NonFaites).toBe(1);
    });

    it('ignore en début de période les propriétés ajoutées depuis', async () => {
      mesuresGenerales = [
        {
          id: 'audit',
          statut: 'aLancer',
          priorite: 'p1',
          echeance: '2026-01-05',
        },
      ];
      activites = [
        uneActivite('2026-02-02', 'ajoutEcheance', {
          nouvelleValeur: '2026-01-05T00:00:00.000Z',
        }),
        uneActivite('2026-02-01', 'ajoutPriorite', { nouvelleValeur: 'p1' }),
      ];

      const { creation } = await lesMesuresDuPlanDAction();

      expect(creation.mesuresP1NonFaites).toBe(0);
      expect(creation.mesuresEcheanceDepassee).toBe(0);
    });

    it('retrouve une échéance supprimée depuis', async () => {
      mesuresGenerales = [{ id: 'audit', statut: 'aLancer' }];
      activites = [
        uneActivite('2026-02-01', 'suppressionEcheance', {
          ancienneValeur: '2026-01-05T00:00:00.000Z',
        }),
      ];

      const { creation } = await lesMesuresDuPlanDAction();

      expect(creation.mesuresEcheanceDepassee).toBe(1);
    });

    it('inclut les changements survenus le premier jour de la période', async () => {
      mesuresGenerales = [{ id: 'audit', statut: 'aLancer', priorite: 'p1' }];
      activites = [
        uneActivite('2026-01-10T18:00:00Z', 'ajoutPriorite', {
          nouvelleValeur: 'p1',
        }),
      ];

      const { creation } = await lesMesuresDuPlanDAction();

      expect(creation.mesuresP1NonFaites).toBe(1);
    });

    it("n'applique une activité qu'à la mesure concernée", async () => {
      mesuresGenerales = [
        { id: 'audit', statut: 'aLancer', priorite: 'p1' },
        { id: 'exigencesSecurite', statut: 'aLancer', priorite: 'p1' },
      ];
      activites = [
        uneActivite('2026-02-01', 'ajoutPriorite', { nouvelleValeur: 'p1' }),
      ];

      const { creation } = await lesMesuresDuPlanDAction();

      expect(creation.mesuresP1NonFaites).toBe(1);
    });
  });
});
