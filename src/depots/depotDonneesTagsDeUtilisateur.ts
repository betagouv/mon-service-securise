import { UUID } from '../typesBasiques.js';
import { PersistanceTS } from '../adaptateurs/persistanceTS.interface.js';
import { Tag } from '../modeles/tagsMesure.js';
import { DepotDonneesAutorisation } from './depotDonneesAutorisations.interface.js';
import { Autorisation } from '../modeles/autorisations/autorisation.js';
import {
  Permissions,
  Rubriques,
} from '../modeles/autorisations/gestionDroits.js';
import { TagDetaille } from '../modeles/tagsMesure.types.js';

const { ECRITURE } = Permissions;
const { SECURISER } = Rubriques;

const parOrdreAlphabetique = (a: Tag, b: Tag) => a.localeCompare(b, 'fr');

export class DepotDonneesTagsDeUtilisateur {
  private readonly persistance: PersistanceTS;
  private readonly depotAutorisations: DepotDonneesAutorisation;

  constructor({
    persistance,
    depotAutorisations,
  }: {
    persistance: PersistanceTS;
    depotAutorisations: DepotDonneesAutorisation;
  }) {
    this.persistance = persistance;
    this.depotAutorisations = depotAutorisations;
  }

  async tagsDeUtilisateur(idUtilisateur: UUID): Promise<Tag[]> {
    const tagsDetailles = await this.tagsDetaillesDeUtilisateur(idUtilisateur);
    return tagsDetailles.map(({ tag }) => tag);
  }

  async tagsDetaillesDeUtilisateur(
    idUtilisateur: UUID
  ): Promise<TagDetaille[]> {
    const tagsDetailles = await this.persistance.lisTagsDetaillesDesServices(
      await this.idsServicesEnEcriture(idUtilisateur)
    );
    return tagsDetailles.sort((a, b) => parOrdreAlphabetique(a.tag, b.tag));
  }

  private async idsServicesEnEcriture(idUtilisateur: UUID): Promise<UUID[]> {
    const autorisations: Autorisation[] =
      await this.depotAutorisations.autorisations(idUtilisateur);

    return autorisations
      .filter((a) => a.aLaPermission(ECRITURE, SECURISER))
      .map((a) => a.idService);
  }
}
