import { UUID } from '../typesBasiques.js';
import { IdMesure } from './service.types.js';
import { DonneesTagsMesure, Tag } from './tagsMesure.js';

type IdentifiantMesure = IdMesure | UUID;

export type DonneesTagsDuService = {
  idService: UUID;
  mesures: DonneesTagsMesure[];
};

const sansDoublons = (tags: Tag[]) => [...new Set(tags)];

export class TagsDuService {
  readonly idService: UUID;
  readonly #tagsParMesure: Map<IdentifiantMesure, Tag[]>;

  private constructor(idService: UUID, mesures: DonneesTagsMesure[]) {
    this.idService = idService;
    this.#tagsParMesure = new Map(
      mesures.map(({ idMesure, tags }) => [idMesure, tags])
    );
  }

  static hydrate(idService: UUID, mesures: DonneesTagsMesure[]) {
    return new TagsDuService(idService, mesures);
  }

  donnees(): DonneesTagsDuService {
    return {
      idService: this.idService,
      mesures: [...this.#tagsParMesure].map(([idMesure, tags]) => ({
        idMesure,
        tags,
      })),
    };
  }

  applique(idMesure: IdentifiantMesure, tags: Tag[]) {
    this.#tagsParMesure.set(idMesure, sansDoublons(tags));
  }

  modifie(
    idMesure: IdentifiantMesure,
    { ajoutes, retires }: { ajoutes: Tag[]; retires: Tag[] }
  ) {
    const tagsActuels = this.#tagsParMesure.get(idMesure) ?? [];
    const tagsConserves = tagsActuels.filter((tag) => !retires.includes(tag));
    this.applique(idMesure, [...tagsConserves, ...ajoutes]);
  }

  possede(tag: Tag): boolean {
    return [...this.#tagsParMesure.values()].some((tags) => tags.includes(tag));
  }

  supprime(cible: Tag) {
    this.#transformeChaqueMesure((tags) => tags.filter((t) => t !== cible));
  }

  renomme(avant: Tag, apres: Tag) {
    this.#transformeChaqueMesure((tags) =>
      tags.map((t) => (t === avant ? apres : t))
    );
  }

  #transformeChaqueMesure(transformation: (tags: Tag[]) => Tag[]) {
    this.#tagsParMesure.forEach((tags, idMesure) =>
      this.applique(idMesure, transformation(tags))
    );
  }
}
