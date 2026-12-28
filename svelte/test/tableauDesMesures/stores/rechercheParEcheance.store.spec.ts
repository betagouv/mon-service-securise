import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { appliqueFiltreEcheanceDepassee } from '../../../lib/tableauDesMesures/stores/rechercheParEcheance.store';
import type { MesureSpecifique } from '../../../lib/tableauDesMesures/tableauDesMesures.d';

const uneMesure = (statut?: string, echeance?: string) =>
  ({ statut, echeance }) as MesureSpecifique;

describe('Le filtre par échéance dépassée', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-03-15T10:00:00Z') });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each(['aLancer', 'enCours'])(
    "conserve une mesure au statut %s dont l'échéance est passée",
    (statut) => {
      expect(
        appliqueFiltreEcheanceDepassee(
          uneMesure(statut, '2026-03-14T00:00:00.000Z')
        )
      ).toBe(true);
    }
  );

  it.each(['fait', 'nonFait', undefined])(
    "écarte une mesure au statut %s même si l'échéance est passée",
    (statut) => {
      expect(
        appliqueFiltreEcheanceDepassee(
          uneMesure(statut, '2026-03-14T00:00:00.000Z')
        )
      ).toBe(false);
    }
  );

  it("écarte une mesure dont l'échéance est le jour même", () => {
    expect(
      appliqueFiltreEcheanceDepassee(
        uneMesure('aLancer', '2026-03-15T00:00:00.000Z')
      )
    ).toBe(false);
  });

  it('écarte une mesure sans échéance', () => {
    expect(appliqueFiltreEcheanceDepassee(uneMesure('aLancer'))).toBe(false);
  });
});
