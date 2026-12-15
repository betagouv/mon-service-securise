import { beforeEach, describe, expect, it } from 'vitest';
import { get } from 'svelte/store';
import { rechercheParPriorite } from '../../../lib/tableauDesMesures/stores/rechercheParPriorite.store';
import { nombreResultats } from '../../../lib/tableauDesMesures/stores/nombreDeResultats.store';
import { rechercheMesMesures } from '../../../lib/tableauDesMesures/stores/rechercheMesMesures.store';
import { rechercheParTags } from '../../../lib/tableauDesMesures/stores/rechercheParTags.store';

describe('Le store dérivé du nombre des résultats de recherche de mesure', () => {
  beforeEach(() => {
    rechercheParPriorite.set([]);
    rechercheMesMesures.set(false);
    rechercheParTags.set([]);
  });

  describe("sur application d'un filtre de priorité", () => {
    it("indique qu'un filtre est appliqué", () => {
      rechercheParPriorite.set(['p1']);

      const { aDesFiltresAppliques } = get(nombreResultats);

      expect(aDesFiltresAppliques).toBe(true);
    });
  });

  describe("sur application d'un filtre de tags", () => {
    it("indique qu'un filtre est appliqué", () => {
      rechercheParTags.set(['API']);

      const { aDesFiltresAppliques } = get(nombreResultats);

      expect(aDesFiltresAppliques).toBe(true);
    });
  });

  describe('sur application du filtre `Mes mesures`', () => {
    it("indique qu'un filtre est appliqué", () => {
      rechercheMesMesures.set(true);

      const { aDesFiltresAppliques } = get(nombreResultats);

      expect(aDesFiltresAppliques).toBe(true);
    });
  });
});
