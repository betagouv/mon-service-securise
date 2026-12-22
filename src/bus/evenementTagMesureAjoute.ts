import { UUID } from '../typesBasiques.js';

export class EvenementTagMesureAjoute {
  readonly idService: UUID;
  readonly idMesure: string;

  constructor({ idService, idMesure }: { idService: UUID; idMesure: string }) {
    this.idService = idService;
    this.idMesure = idMesure;
  }
}
