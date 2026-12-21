import type { ServiceAvecMesuresAssociees } from '../listeMesures.d';
import { mesuresDesServicesModifiables } from './couvertureTags';

export const idsModelesModifiables = (
  services: ServiceAvecMesuresAssociees[]
): Set<string> =>
  new Set(
    mesuresDesServicesModifiables(services).map(({ idModele }) => idModele)
  );
