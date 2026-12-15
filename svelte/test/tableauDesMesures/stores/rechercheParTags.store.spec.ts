import { describe, expect, it } from 'vitest';
import { appliqueFiltreParTags } from '../../../lib/tableauDesMesures/stores/rechercheParTags.store';
import type { MesureSpecifique } from '../../../lib/tableauDesMesures/tableauDesMesures.d';

const mesureAvecTags = (tags?: string[]) => ({ tags }) as MesureSpecifique;

describe('Le filtre par tags', () => {
  it("conserve une mesure qui porte l'un des tags sélectionnés", () => {
    expect(
      appliqueFiltreParTags(mesureAvecTags(['API', 'Cloud']), ['RGPD', 'API'])
    ).toBe(true);
  });

  it('écarte une mesure qui ne porte aucun des tags sélectionnés', () => {
    expect(appliqueFiltreParTags(mesureAvecTags(['Cloud']), ['API'])).toBe(
      false
    );
  });

  it("écarte une mesure qui n'a pas de tags", () => {
    expect(appliqueFiltreParTags(mesureAvecTags(), ['API'])).toBe(false);
  });
});
