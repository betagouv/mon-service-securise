import { UUID } from '../typesBasiques.js';
import { PersistanceTS } from '../adaptateurs/persistanceTS.interface.js';
import { Tag, TagsMesure } from '../modeles/tagsMesure.js';
import { DepotDonneesAutorisation } from './depotDonneesAutorisations.interface.js';
import { Autorisation } from '../modeles/autorisations/autorisation.js';
import {
  Permissions,
  Rubriques,
} from '../modeles/autorisations/gestionDroits.js';
import { TagDetaille } from '../modeles/tagsMesure.types.js';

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
    const donnees = await this.persistance.lisTagsMesuresDesServices([
      idService,
    ]);
    return donnees.map(({ idMesure, tags }) =>
      TagsMesure.hydrate(idService, { idMesure, tags })
    );
  }

  async tagsDeUtilisateur(idUtilisateur: UUID): Promise<Tag[]> {
    const autorisations: Autorisation[] =
      await this.depotAutorisations.autorisations(idUtilisateur);
    const idsServicesEnEcriture = autorisations
      .filter((a) => a.aLaPermission(ECRITURE, SECURISER))
      .map((a) => a.idService);

    const tagsMesures = await this.persistance.lisTagsMesuresDesServices(
      idsServicesEnEcriture
    );
    const tousLesTags = tagsMesures.flatMap(({ tags }) => tags);

    return [...new Set(tousLesTags)].sort((a, b) => a.localeCompare(b, 'fr'));
  }

  // eslint-disable-next-line class-methods-use-this
  async tagsDetaillesDeUtilisateur(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _idUtilisateur: UUID
  ): Promise<TagDetaille[]> {
    const idEnDur = 'df5c1899-5458-44b6-9844-f089d9fcee31';
    return [
      { tag: 'API', idServices: [idEnDur, idEnDur], nombreMesures: 8 },
      { tag: 'Hébergement', idServices: [idEnDur], nombreMesures: 10 },
      { tag: 'Données personnelles', idServices: [idEnDur], nombreMesures: 13 },
    ];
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
