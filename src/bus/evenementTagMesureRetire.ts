import { UUID } from '../typesBasiques.js';

export class EvenementTagMesureRetire {
  readonly idService: UUID;
  readonly idMesure: string;

  constructor({ idService, idMesure }: { idService: UUID; idMesure: string }) {
    this.idService = idService;
    this.idMesure = idMesure;
  }
}
