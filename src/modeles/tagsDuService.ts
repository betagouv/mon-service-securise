import { UUID } from '../typesBasiques.js';
import { IdMesure } from './service.types.js';
import { DonneesTagsMesure, Tag } from './tagsMesure.js';

type IdentifiantMesure = IdMesure | UUID;

export type DonneesTagsDuService = {
  idService: UUID;
  mesures: DonneesTagsMesure[];
};

export type ChangementsTags = { ajoutes: Tag[]; retires: Tag[] };

export type ChangementsTagsDeMesure = ChangementsTags & {
  idMesure: IdentifiantMesure;
};

const sansDoublons = (tags: Tag[]) => [...new Set(tags)];

const absentsDe = (reference: Tag[]) => (tags: Tag[]) =>
  tags.filter((tag) => !reference.includes(tag));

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

  applique(idMesure: IdentifiantMesure, tags: Tag[]): ChangementsTags {
    const avant = this.#tagsParMesure.get(idMesure) ?? [];
    const apres = sansDoublons(tags);
    this.#tagsParMesure.set(idMesure, apres);
    return {
      ajoutes: absentsDe(avant)(apres),
      retires: absentsDe(apres)(avant),
    };
  }

  modifie(
    idMesure: IdentifiantMesure,
    { ajoutes, retires }: ChangementsTags
  ): ChangementsTags {
    const tagsActuels = this.#tagsParMesure.get(idMesure) ?? [];
    const tagsConserves = tagsActuels.filter((tag) => !retires.includes(tag));
    return this.applique(idMesure, [...tagsConserves, ...ajoutes]);
  }

  possede(tag: Tag): boolean {
    return [...this.#tagsParMesure.values()].some((tags) => tags.includes(tag));
  }

  supprime(cible: Tag): ChangementsTagsDeMesure[] {
    return this.#transformeChaqueMesure((tags) =>
      tags.filter((t) => t !== cible)
    );
  }

  renomme(avant: Tag, apres: Tag): ChangementsTagsDeMesure[] {
    return this.#transformeChaqueMesure((tags) =>
      tags.map((t) => (t === avant ? apres : t))
    );
  }

  #transformeChaqueMesure(
    transformation: (tags: Tag[]) => Tag[]
  ): ChangementsTagsDeMesure[] {
    return [...this.#tagsParMesure]
      .map(([idMesure, tags]) => ({
        idMesure,
        ...this.applique(idMesure, transformation(tags)),
      }))
      .filter(({ ajoutes, retires }) => ajoutes.length + retires.length > 0);
  }
}
