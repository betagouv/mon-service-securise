import type { ServiceAvecMesuresAssociees } from '../listeMesures.d';
import type {
  CouvertureTag,
  MesureDansUnService,
} from './couvertureTags.types';

const mesuresGeneralesDuService = ({
  id: idService,
  mesuresAssociees,
}: ServiceAvecMesuresAssociees): MesureDansUnService[] =>
  Object.entries(mesuresAssociees).map(([idMesure, { tags = [] }]) => ({
    idService,
    idModele: idMesure,
    idMesure,
    tags,
  }));

const mesuresSpecifiquesIssuesDeModelesDuService = ({
  id: idService,
  mesuresSpecifiques,
}: ServiceAvecMesuresAssociees): MesureDansUnService[] =>
  mesuresSpecifiques
    .filter(({ idModele }) => idModele)
    .map(({ id, idModele, tags = [] }) => ({
      idService,
      idModele: idModele!,
      idMesure: id,
      tags,
    }));

export const mesuresDesServicesModifiables = (
  services: ServiceAvecMesuresAssociees[]
): MesureDansUnService[] =>
  services
    .filter(({ peutEtreModifie }) => peutEtreModifie)
    .flatMap((service) => [
      ...mesuresGeneralesDuService(service),
      ...mesuresSpecifiquesIssuesDeModelesDuService(service),
    ]);

export const parModele = (mesures: MesureDansUnService[]) =>
  Object.groupBy(mesures, ({ idModele }) => idModele) as Record<
    string,
    MesureDansUnService[]
  >;

const tagsPresents = (mesures: MesureDansUnService[]) => [
  ...new Set(mesures.flatMap(({ tags }) => tags)),
];

const parOrdreAlphabetique = (a: CouvertureTag, b: CouvertureTag) =>
  a.tag.localeCompare(b.tag, 'fr');

const couvertureDesTags = (mesures: MesureDansUnService[]): CouvertureTag[] =>
  tagsPresents(mesures)
    .map((tag) => ({
      tag,
      nombreServices: mesures.filter(({ tags }) => tags.includes(tag)).length,
      nombreServicesPossibles: mesures.length,
    }))
    .sort(parOrdreAlphabetique);

export const couvertureParModele = (
  services: ServiceAvecMesuresAssociees[]
): Record<string, CouvertureTag[]> =>
  Object.fromEntries(
    Object.entries(parModele(mesuresDesServicesModifiables(services)))
      .map(([idModele, mesures]) => [idModele, couvertureDesTags(mesures)])
      .filter(([, couverture]) => couverture.length > 0)
  );

export const complementDeCouverture = ({
  nombreServices,
  nombreServicesPossibles,
}: CouvertureTag): string | undefined =>
  nombreServices < nombreServicesPossibles
    ? `${nombreServices}/${nombreServicesPossibles} services`
    : undefined;
