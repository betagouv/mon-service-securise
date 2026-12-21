import type { ServiceAvecMesuresAssociees } from '../listeMesures.d';
import type { MesureDansUnService } from './couvertureTags.types';
import { mesuresDesServicesModifiables } from './couvertureTags';

export type ModificationsTags = { ajoutes: string[]; retires: string[] };

export type ModificationsTagsDuService = {
  idService: string;
  mesures: ({ idMesure: string } & ModificationsTags)[];
};

const modificationsDeLaMesure = (
  { idMesure, tags }: MesureDansUnService,
  { ajoutes, retires }: ModificationsTags
) => ({
  idMesure,
  ajoutes: ajoutes.filter((tag) => !tags.includes(tag)),
  retires: retires.filter((tag) => tags.includes(tag)),
});

const changeQuelqueChose = ({ ajoutes, retires }: ModificationsTags) =>
  ajoutes.length > 0 || retires.length > 0;

type ModificationsDeLaMesure = {
  idService: string;
  idMesure: string;
} & ModificationsTags;

export const regroupeParService = (
  mesuresModifiees: ModificationsDeLaMesure[]
): ModificationsTagsDuService[] => {
  const parService = Object.groupBy(
    mesuresModifiees,
    ({ idService }) => idService
  );

  return Object.entries(parService).map(([idService, mesures]) => ({
    idService,
    mesures: mesures!.map(({ idMesure, ajoutes, retires }) => ({
      idMesure,
      ajoutes,
      retires,
    })),
  }));
};

export const modificationsDeLaSelection = (
  services: ServiceAvecMesuresAssociees[],
  idsModeles: string[],
  modifications: ModificationsTags
): ModificationsTagsDuService[] => {
  const mesuresModifiees = mesuresDesServicesModifiables(services)
    .filter(({ idModele }) => idsModeles.includes(idModele))
    .map((mesure) => ({
      idService: mesure.idService,
      ...modificationsDeLaMesure(mesure, modifications),
    }))
    .filter(changeQuelqueChose);

  return regroupeParService(mesuresModifiees);
};
