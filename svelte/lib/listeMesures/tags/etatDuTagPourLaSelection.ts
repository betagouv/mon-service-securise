import type { ServiceAvecMesuresAssociees } from '../listeMesures.d';
import type { MesureDansUnService } from './couvertureTags.types';
import { mesuresDesServicesModifiables, parModele } from './couvertureTags';

export type EtatDuTag = 'coche' | 'indetermine' | 'decoche';

type MesureSelectionnee = MesureDansUnService[];

const portentLeTag = (mesures: MesureDansUnService[], tag: string) =>
  mesures.filter(({ tags }) => tags.includes(tag));

const presenceDuTag = (
  services: ServiceAvecMesuresAssociees[],
  idsModeles: string[],
  tag: string
) => {
  const mesuresParModele = parModele(mesuresDesServicesModifiables(services));
  const selection: MesureSelectionnee[] = idsModeles
    .map((idModele) => mesuresParModele[idModele])
    .filter((mesure) => mesure !== undefined);

  const avecLeTag = selection.filter(
    (mesure) => portentLeTag(mesure, tag).length > 0
  );
  const completes = avecLeTag.filter(
    (mesure) => portentLeTag(mesure, tag).length === mesure.length
  );

  return { selection, avecLeTag, completes };
};

const etatSelonLaPresence = ({
  selection,
  avecLeTag,
  completes,
}: ReturnType<typeof presenceDuTag>): EtatDuTag => {
  if (selection.length > 0 && completes.length === selection.length)
    return 'coche';
  if (avecLeTag.length > 0) return 'indetermine';
  return 'decoche';
};

export const etatDuTagPourLaSelection = (
  services: ServiceAvecMesuresAssociees[],
  idsModeles: string[],
  tag: string
): EtatDuTag => etatSelonLaPresence(presenceDuTag(services, idsModeles, tag));

const idsServices = (occurrences: MesureDansUnService[]) =>
  new Set(occurrences.map(({ idService }) => idService));

export const legendeDuTagPourLaSelection = (
  services: ServiceAvecMesuresAssociees[],
  idsModeles: string[],
  tag: string
): string | undefined => {
  const presence = presenceDuTag(services, idsModeles, tag);
  if (etatSelonLaPresence(presence) !== 'indetermine') return undefined;

  const { selection, avecLeTag } = presence;
  const occurrences = avecLeTag.flat();
  const servicesConcernes = idsServices(occurrences);
  const servicesSansLeTag = idsServices(
    occurrences.filter(({ tags }) => !tags.includes(tag))
  );

  const manqueSurDesMesures = avecLeTag.length < selection.length;
  const manqueDansDesServices = servicesSansLeTag.size > 0;
  const surLesMesures = `Sur ${avecLeTag.length} des ${selection.length} mesures`;

  if (manqueSurDesMesures && manqueDansDesServices)
    return `${surLesMesures} · pas dans tous vos services`;
  if (manqueSurDesMesures) return surLesMesures;
  return `Pas encore dans ${servicesSansLeTag.size} de vos ${servicesConcernes.size} services`;
};
