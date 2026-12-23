import { UUID } from '../typesBasiques.js';
import { PersistanceTS } from '../adaptateurs/persistanceTS.interface.js';
import {
  DonneesEvolutionIndiceCyber,
  PointEvolutionIndiceCyber,
} from '../modeles/evolutionIndiceCyber.types.js';

export class DepotDonneesEvolutionsIndiceCyber {
  private readonly persistance: PersistanceTS;

  constructor({ persistance }: { persistance: PersistanceTS }) {
    this.persistance = persistance;
  }

  async sauvegardeNouvelIndiceCyber(
    donnees: DonneesEvolutionIndiceCyber
  ): Promise<void> {
    await this.persistance.sauvegardeNouvelIndiceCyber(donnees);
  }

  async lisDernierIndiceCyber(
    idService: UUID
  ): Promise<DonneesEvolutionIndiceCyber | undefined> {
    return this.persistance.lisDernierIndiceCyber(idService);
  }

  async lisEvolutionsIndiceCyber(
    idService: UUID
  ): Promise<PointEvolutionIndiceCyber[]> {
    return this.persistance.lisEvolutionsIndiceCyber(idService);
  }
}
