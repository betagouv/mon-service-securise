import ElementsFabricables from '../elementsFabricables.js';
import PartiePrenante, { DonneesPartiePrenante } from './partiePrenante.js';
import { fabriquePartiePrenante } from './fabriquePartiePrenante.js';
import { TousReferentiels } from '../../referentiel.interface.js';

type DonneesPartiesPrenantes = {
  partiesPrenantes: Array<DonneesPartiePrenante & { type: string }>;
};

class PartiesPrenantes extends ElementsFabricables<PartiePrenante> {
  constructor(
    donnees: Partial<DonneesPartiesPrenantes> = {},
    referentiel?: TousReferentiels
  ) {
    const { partiesPrenantes = [] } = donnees;
    super(fabriquePartiePrenante, { items: partiesPrenantes }, referentiel);
  }
}

export default PartiesPrenantes;
