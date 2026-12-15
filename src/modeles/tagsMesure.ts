import { UUID } from '../typesBasiques.js';
import { IdMesure } from './service.types.js';

export type Tag = string;

export type DonneesTagsMesure = {
  idMesure: IdMesure | UUID;
  tags: Tag[];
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

  supprime(cible: Tag) {
    this.applique(this.#donnees.tags.filter((t) => t !== cible));
  }
}
