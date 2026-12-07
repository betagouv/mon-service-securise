import { UUID } from '../typesBasiques.js';
import { IdMesure } from './service.types.js';

type Tag = string;

type DonneesTagsMesure = {
  idService: UUID;
  idMesure: IdMesure | UUID;
  tags: Tag[];
};

export class TagsMesure {
  readonly #donnees: DonneesTagsMesure;

  private constructor(donnees: DonneesTagsMesure) {
    this.#donnees = donnees;
  }

  static hydrate(donnees: DonneesTagsMesure) {
    return new TagsMesure(donnees);
  }

  donnees() {
    return this.#donnees;
  }

  applique(tags: Tag[]) {
    this.#donnees.tags = tags;
  }
}
