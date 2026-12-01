import {
  DonneesConstructionService,
  DonneesService,
} from '../../src/modeles/service.types.js';

// Ces données factices de service peuvent être partielles ou approximatives : chaque test ne renseigne
// que ce qui le concerne (ex. un identifiant `'123'` au lieu d'un UUID, une version absente ou `'v1'` littérale)

type DonneesServiceDeTest = {
  [Propriete in keyof DonneesService]?: unknown;
} & Record<string, unknown>;

export const donneesServiceDeTest = (
  donnees: DonneesServiceDeTest
): DonneesConstructionService => donnees as DonneesConstructionService;
