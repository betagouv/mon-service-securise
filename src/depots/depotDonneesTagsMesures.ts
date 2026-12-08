import { UUID } from '../typesBasiques.js';
import { PersistanceTS } from '../adaptateurs/persistanceTS.interface.js';
import { TagsMesure } from '../modeles/tagsMesure.js';
import { DepotDonneesAutorisation } from './depotDonneesAutorisations.interface.js';
import { Autorisation } from '../modeles/autorisations/autorisation.js';
import {
  Permissions,
  Rubriques,
} from '../modeles/autorisations/gestionDroits.js';

const { ECRITURE } = Permissions;
const { SECURISER } = Rubriques;

export class DepotDonneesTagsMesures {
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

  async tagsDesMesuresDuService(idService: UUID): Promise<TagsMesure[]> {
    const donnees = await this.persistance.lisTagsMesuresDuService(idService);
    return donnees.map((d) => TagsMesure.hydrate(idService, d));
  }

  async tagsDeUtilisateur(idUtilisateur: UUID): Promise<string[]> {
    const autorisations: Autorisation[] =
      await this.depotAutorisations.autorisations(idUtilisateur);
    const idsServicesEnEcriture = autorisations
      .filter((a) => a.aLaPermission(ECRITURE, SECURISER))
      .map((a) => a.idService);

    const tagsParService = await Promise.all(
      idsServicesEnEcriture.map((id) =>
        this.persistance.lisTagsMesuresDuService(id)
      )
    );
    const tousLesTags = tagsParService.flat().flatMap(({ tags }) => tags);

    return [...new Set(tousLesTags)].sort((a, b) => a.localeCompare(b, 'fr'));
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
