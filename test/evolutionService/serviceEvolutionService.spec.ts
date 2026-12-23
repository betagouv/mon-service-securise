import { ServiceEvolutionService } from '../../src/evolutionService/serviceEvolutionService.ts';
import { DepotDonnees } from '../../src/depotDonnees.interface.ts';
import { DonneesIndiceCyber } from '../../src/modeles/indiceCyber.type.ts';
import { PointEvolutionIndiceCyber } from '../../src/modeles/evolutionIndiceCyber.types.ts';
import { DonneesDossier } from '../../src/modeles/dossier.ts';
import { creeReferentiel } from '../../src/referentiel.ts';
import { UUID } from '../../src/typesBasiques.ts';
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

  const unPoint = (
    date: string,
    indiceCyber: number,
    indiceCyberPersonnalise: number
  ): PointEvolutionIndiceCyber => ({
    date: new Date(date),
    indiceCyber: unIndiceCyber(indiceCyber),
    indiceCyberPersonnalise: unIndiceCyber(indiceCyberPersonnalise),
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

  describe('concernant les débuts de période', () => {
    const referentiel = creeReferentiel();

    const unDossierHomologueLe = (date: string) =>
      unDossier(referentiel).quiEstComplet().avecDecision(date, 'unAn');

    const debutsDePeriodeLe = async (
      maintenant: string,
      dossiers: Partial<DonneesDossier>[] = []
    ) => {
      const service = unService(referentiel)
        .avecId(idService)
        .avecDossiers(dossiers)
        .construis();
      const { debutsDePeriode } = await new ServiceEvolutionService({
        depotDonnees,
        adaptateurHorloge: { maintenant: () => new Date(maintenant) },
      }).evolution(service);
      return debutsDePeriode;
    };

    it('fait débuter la création au premier indice connu', async () => {
      historique = [
        unPoint('2026-01-10', 1, 1.5),
        unPoint('2026-02-10', 2, 2.5),
      ];

      const { creation } = await debutsDePeriodeLe('2026-03-15');

      expect(creation).toBe('2026-01-10');
    });

    it("fait débuter la création à la date du jour si le service n'a pas d'historique", async () => {
      const { creation } = await debutsDePeriodeLe('2026-03-15');

      expect(creation).toBe('2026-03-15');
    });

    it("fournit la date d'homologation du dossier actif", async () => {
      const { derniereHomologation } = await debutsDePeriodeLe('2026-03-15', [
        unDossierHomologueLe('2026-02-01').donnees,
      ]);

      expect(derniereHomologation).toBe('2026-02-01');
    });

    it("fournit la date d'homologation même si elle a expiré", async () => {
      const { derniereHomologation } = await debutsDePeriodeLe('2026-03-15', [
        unDossierHomologueLe('2024-02-01').donnees,
      ]);

      expect(derniereHomologation).toBe('2024-02-01');
    });

    it("ne fournit pas de date d'homologation si aucun dossier n'est actif", async () => {
      const { derniereHomologation } = await debutsDePeriodeLe('2026-03-15', [
        unDossierHomologueLe('2026-02-01').quiEstNonFinalise().donnees,
      ]);

      expect(derniereHomologation).toBeUndefined();
    });

    it("ne fournit pas une date d'homologation dans le futur", async () => {
      const { derniereHomologation } = await debutsDePeriodeLe('2026-03-15', [
        unDossierHomologueLe('2026-04-01').donnees,
      ]);

      expect(derniereHomologation).toBeUndefined();
    });
  });
});
