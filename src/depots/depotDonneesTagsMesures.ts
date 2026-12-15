import { UUID } from '../typesBasiques.js';
import { PersistanceTS } from '../adaptateurs/persistanceTS.interface.js';
import { Tag, TagsMesure } from '../modeles/tagsMesure.js';
import { DepotDonneesAutorisation } from './depotDonneesAutorisations.interface.js';
import { Autorisation } from '../modeles/autorisations/autorisation.js';
import {
  Permissions,
  Rubriques,
} from '../modeles/autorisations/gestionDroits.js';
import {
  DonneesTagsMesureDuService,
  TagDetaille,
} from '../modeles/tagsMesure.types.js';

const { ECRITURE } = Permissions;
const { SECURISER } = Rubriques;

const parOrdreAlphabetique = (a: Tag, b: Tag) => a.localeCompare(b, 'fr');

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

  async tagsDesMesuresDesServices(
    idUtilisateur: UUID,
    idsServices: UUID[]
  ): Promise<TagsMesure[]> {
    const idsServicesEnEcriture = (
      await this.idsServicesEnEcriture(idUtilisateur)
    ).filter((idService) => idsServices.includes(idService));

    const donnees = await this.persistance.lisTagsMesuresDesServices(
      idsServicesEnEcriture
    );
    return donnees.map(({ idService, idMesure, tags }) =>
      TagsMesure.hydrate(idService, { idMesure, tags })
    );
  }

  async tagsDeUtilisateur(idUtilisateur: UUID): Promise<Tag[]> {
    const tagsMesures =
      await this.tagsMesuresDesServicesEnEcriture(idUtilisateur);

    const tousLesTags = tagsMesures.flatMap(({ tags }) => tags);

    return [...new Set(tousLesTags)].sort(parOrdreAlphabetique);
  }

  async tagsDetaillesDeUtilisateur(
    idUtilisateur: UUID
  ): Promise<TagDetaille[]> {
    const tagsMesures =
      await this.tagsMesuresDesServicesEnEcriture(idUtilisateur);

    const detailsParTag = new Map<Tag, TagDetaille>();

    tagsMesures.forEach(({ idService, tags }) => {
      tags.forEach((tag) => {
        const detail = detailsParTag.get(tag) ?? {
          tag,
          idServices: [],
          nombreMesures: 0,
        };

        if (!detail.idServices.includes(idService))
          detail.idServices.push(idService);

        detail.nombreMesures += 1;

        detailsParTag.set(tag, detail);
      });
    });

    return [...detailsParTag.values()];
  }

  private async tagsMesuresDesServicesEnEcriture(
    idUtilisateur: UUID
  ): Promise<DonneesTagsMesureDuService[]> {
    return this.persistance.lisTagsMesuresDesServices(
      await this.idsServicesEnEcriture(idUtilisateur)
    );
  }

  private async idsServicesEnEcriture(idUtilisateur: UUID): Promise<UUID[]> {
    const autorisations: Autorisation[] =
      await this.depotAutorisations.autorisations(idUtilisateur);

    return autorisations
      .filter((a) => a.aLaPermission(ECRITURE, SECURISER))
      .map((a) => a.idService);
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
