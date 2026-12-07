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

  async sauvegarde(tagsMesure: TagsMesure): Promise<void> {
    const { idService, ...donnees } = tagsMesure.donnees();
    await this.persistance.sauvegardeTagsMesure(idService, donnees);
  }
}
