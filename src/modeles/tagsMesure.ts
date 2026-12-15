import { UUID } from '../typesBasiques.js';
import { IdMesure } from './service.types.js';

export type Tag = string;

export type DonneesTagsMesure = {
  idMesure: IdMesure | UUID;
  tags: Tag[];
};

export type TagDetaille = {
  tag: Tag;
  idServices: UUID[];
  nombreMesures: number;
};

export class TagsMesure {
  readonly #idService: UUID;
  readonly #donnees: DonneesTagsMesure;

  private constructor(idService: UUID, donnees: DonneesTagsMesure) {
    this.#idService = idService;
    this.#donnees = donnees;
  }

  static hydrate(idService: UUID, donnees: DonneesTagsMesure) {
    return new TagsMesure(idService, donnees);
  }

  donnees(): DonneesTagsMesure & { idService: UUID } {
    return { ...this.#donnees, idService: this.#idService };
  }

  applique(tags: Tag[]) {
    this.#donnees.tags = tags;
  }
}
