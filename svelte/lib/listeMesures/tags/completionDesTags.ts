import type { ServiceAvecMesuresAssociees } from '../listeMesures.d';
import type { MesureDansUnService } from './couvertureTags.types';
import { mesuresDesServicesModifiables, parModele } from './couvertureTags';
import {
  type ModificationsTagsDuService,
  regroupeParService,
} from './modificationsDeLaSelection';

export type CompletionDesTags = {
  modifications: ModificationsTagsDuService[];
  nombreTags: number;
  nombreServices: number;
};

const tagsManquantsDuModele = (mesures: MesureDansUnService[]) => {
  const tagsDuModele = new Set(mesures.flatMap(({ tags }) => tags));
  return mesures.map(({ idService, idMesure, tags }) => ({
    idService,
    idMesure,
    ajoutes: [...tagsDuModele].filter((tag) => !tags.includes(tag)),
    retires: [],
  }));
};

export const completionDesTags = (
  services: ServiceAvecMesuresAssociees[]
): CompletionDesTags => {
  const mesuresACompleter = Object.values(
    parModele(mesuresDesServicesModifiables(services))
  )
    .flatMap(tagsManquantsDuModele)
    .filter(({ ajoutes }) => ajoutes.length > 0);

  return {
    modifications: regroupeParService(mesuresACompleter),
    nombreTags: new Set(mesuresACompleter.flatMap(({ ajoutes }) => ajoutes))
      .size,
    nombreServices: new Set(mesuresACompleter.map(({ idService }) => idService))
      .size,
  };
};
