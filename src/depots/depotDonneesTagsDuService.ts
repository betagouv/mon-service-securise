import { UUID } from '../typesBasiques.js';
import { PersistanceTS } from '../adaptateurs/persistanceTS.interface.js';
import { TagsDuService } from '../modeles/tagsDuService.js';

export class DepotDonneesTagsDuService {
  private readonly persistance: PersistanceTS;

  constructor({ persistance }: { persistance: PersistanceTS }) {
    this.persistance = persistance;
  }

  async lis(idService: UUID): Promise<TagsDuService> {
    const [tagsDuService] = await this.lisPlusieurs([idService]);
    return tagsDuService;
  }

  async lisPlusieurs(idsServices: UUID[]): Promise<TagsDuService[]> {
    const donnees = await this.persistance.lisTagsDesServices(idsServices);

    const mesuresDuService = (idService: UUID) =>
      donnees.find((d) => d.idService === idService)?.mesures ?? [];

    return idsServices.map((idService) =>
      TagsDuService.hydrate(idService, mesuresDuService(idService))
    );
  }

  async sauvegarde(tagsDesServices: TagsDuService[]): Promise<void> {
    await this.persistance.sauvegardeTagsDesServices(
      tagsDesServices.map((t) => t.donnees())
    );
  }
}
