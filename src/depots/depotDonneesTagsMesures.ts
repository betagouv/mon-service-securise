import { UUID } from '../typesBasiques.js';
import { PersistanceTS } from '../adaptateurs/persistanceTS.interface.js';
import { TagsMesure } from '../modeles/tagsMesure.js';

export class DepotDonneesTagsMesures {
  private readonly persistance: PersistanceTS;

  constructor({ persistance }: { persistance: PersistanceTS }) {
    this.persistance = persistance;
  }

  async tagsDesMesuresDuService(idService: UUID): Promise<TagsMesure[]> {
    const donnees = await this.persistance.lisTagsMesuresDuService(idService);
    return donnees.map((d) => TagsMesure.hydrate(idService, d));
  }

  async sauvegarde(idService: UUID, tagsMesures: TagsMesure[]): Promise<void> {
    await this.persistance.sauvegardeTagsMesures(
      idService,
      tagsMesures.map((t) => {
        const { idMesure, tags } = t.donnees();
        return { idMesure, tags };
      })
    );
  }
}
