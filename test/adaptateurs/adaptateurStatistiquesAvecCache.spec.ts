import { adaptateurStatistiquesAvecCache } from '../../src/adaptateurs/adaptateurStatistiquesAvecCache.ts';
import {
  AdaptateurStatistiques,
  StatistiquesPubliques,
} from '../../src/adaptateurs/adaptateurStatistiques.interface.ts';

const UNE_HEURE_EN_MS = 60 * 60 * 1000;

const desStatistiques = (nombre: number): StatistiquesPubliques => ({
  utilisateurs: { nombre },
  services: { nombre },
  vulnerabilites: { nombre },
});

describe("L'adaptateur de statistiques publiques avec cache", () => {
  let nombreAppels: number;
  let adaptateurSousJacent: AdaptateurStatistiques;

  beforeEach(() => {
    nombreAppels = 0;
    adaptateurSousJacent = {
      recupereStatistiques: async () => {
        nombreAppels += 1;
        return desStatistiques(nombreAppels);
      },
    };
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-02T10:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const adaptateur = () =>
    adaptateurStatistiquesAvecCache(adaptateurSousJacent, UNE_HEURE_EN_MS);

  it("renvoie les statistiques de l'adaptateur sous-jacent", async () => {
    const statistiques = await adaptateur().recupereStatistiques();

    expect(statistiques).toEqual(desStatistiques(1));
  });

  it("n'interroge qu'une fois l'adaptateur sous-jacent pendant la durée du cache", async () => {
    const avecCache = adaptateur();

    await avecCache.recupereStatistiques();
    vi.advanceTimersByTime(UNE_HEURE_EN_MS - 1);
    const statistiques = await avecCache.recupereStatistiques();

    expect(nombreAppels).toBe(1);
    expect(statistiques).toEqual(desStatistiques(1));
  });

  it("réinterroge l'adaptateur sous-jacent une fois le cache expiré", async () => {
    const avecCache = adaptateur();

    await avecCache.recupereStatistiques();
    vi.advanceTimersByTime(UNE_HEURE_EN_MS);
    const statistiques = await avecCache.recupereStatistiques();

    expect(nombreAppels).toBe(2);
    expect(statistiques).toEqual(desStatistiques(2));
  });

  it("n'interroge qu'une fois l'adaptateur sous-jacent pour des demandes simultanées", async () => {
    const avecCache = adaptateur();

    await Promise.all([
      avecCache.recupereStatistiques(),
      avecCache.recupereStatistiques(),
    ]);

    expect(nombreAppels).toBe(1);
  });

  it("réinterroge l'adaptateur sous-jacent après une erreur, sans attendre l'expiration du cache", async () => {
    adaptateurSousJacent = {
      recupereStatistiques: async () => {
        nombreAppels += 1;
        if (nombreAppels === 1) throw new Error('Base indisponible');
        return desStatistiques(nombreAppels);
      },
    };
    const avecCache = adaptateur();

    await expect(avecCache.recupereStatistiques()).rejects.toThrow(
      'Base indisponible'
    );
    const statistiques = await avecCache.recupereStatistiques();

    expect(statistiques).toEqual(desStatistiques(2));
  });
});
