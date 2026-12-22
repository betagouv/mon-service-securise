import { UUID } from '../typesBasiques.js';
import { DepotDonnees } from '../depotDonnees.interface.js';
import { Autorisation } from '../modeles/autorisations/autorisation.js';
import {
  Permissions,
  Rubriques,
} from '../modeles/autorisations/gestionDroits.js';
import { DonneesTagsMesure, Tag } from '../modeles/tagsMesure.js';
import {
  ChangementsTags,
  ChangementsTagsDeMesure,
  TagsDuService,
} from '../modeles/tagsDuService.js';
import { ErreurDroitsInsuffisantsPourModifierLesTags } from '../erreurs.js';
import BusEvenements from '../bus/busEvenements.js';
import { EvenementTagMesureAjoute } from '../bus/evenementTagMesureAjoute.js';
import { EvenementTagMesureRetire } from '../bus/evenementTagMesureRetire.js';

const { ECRITURE } = Permissions;
const { SECURISER } = Rubriques;

export type ModificationsTagsDuService = {
  idService: UUID;
  mesures: { idMesure: string; ajoutes: Tag[]; retires: Tag[] }[];
};

type ChangementsTagsMesure = ChangementsTags & {
  idService: UUID;
  idMesure: string;
};

export class ServiceTagsMesures {
  private readonly depotDonnees: DepotDonnees;
  private readonly busEvenements: BusEvenements;

  constructor({
    depotDonnees,
    busEvenements,
  }: {
    depotDonnees: DepotDonnees;
    busEvenements: BusEvenements;
  }) {
    this.depotDonnees = depotDonnees;
    this.busEvenements = busEvenements;
  }

  async renomme(idUtilisateur: UUID, avant: Tag, apres: Tag): Promise<void> {
    await this.appliqueModificationAuxServicesAutorises(
      avant,
      idUtilisateur,
      (tags) => tags.renomme(avant, apres)
    );
  }

  async supprime(idUtilisateur: UUID, tag: Tag): Promise<void> {
    const changements = await this.appliqueModificationAuxServicesAutorises(
      tag,
      idUtilisateur,
      (tags) => tags.supprime(tag)
    );
    await this.publie(changements);
  }

  async applique(idService: UUID, mesures: DonneesTagsMesure[]): Promise<void> {
    const tagsDuService = await this.depotDonnees.tagsDuService(idService);
    const changements = mesures.map(({ idMesure, tags }) => ({
      idService,
      idMesure,
      ...tagsDuService.applique(idMesure, tags),
    }));
    await this.depotDonnees.sauvegardeTagsDesServices([tagsDuService]);
    await this.publie(changements);
  }

  async modifie(
    idUtilisateur: UUID,
    modifications: ModificationsTagsDuService[]
  ): Promise<void> {
    const idsServices = modifications.map(({ idService }) => idService);
    const idsServicesEnEcriture =
      await this.idsServicesEnEcriture(idUtilisateur);
    if (!idsServices.every((id) => idsServicesEnEcriture.includes(id)))
      throw new ErreurDroitsInsuffisantsPourModifierLesTags();

    const tagsDesServices =
      await this.depotDonnees.tagsDesServices(idsServices);
    const changements = tagsDesServices.flatMap((tagsDuService) => {
      const { idService } = tagsDuService;
      const { mesures } = modifications.find(
        (modification) => modification.idService === idService
      )!;
      return mesures.map(({ idMesure, ajoutes, retires }) => ({
        idService,
        idMesure,
        ...tagsDuService.modifie(idMesure, { ajoutes, retires }),
      }));
    });

    await this.depotDonnees.sauvegardeTagsDesServices(tagsDesServices);
    await this.publie(changements);
  }

  private async appliqueModificationAuxServicesAutorises(
    tag: Tag,
    idUtilisateur: UUID,
    modification: (tags: TagsDuService) => ChangementsTagsDeMesure[]
  ): Promise<ChangementsTagsMesure[]> {
    const tagsDesServices = await this.depotDonnees.tagsDesServices(
      await this.idsServicesEnEcriture(idUtilisateur)
    );

    const concernes = tagsDesServices.filter((t) => t.possede(tag));
    const changements = concernes.flatMap((tagsDuService) =>
      modification(tagsDuService).map((changement) => ({
        idService: tagsDuService.idService,
        ...changement,
      }))
    );

    await this.depotDonnees.sauvegardeTagsDesServices(concernes);
    return changements;
  }

  private async publie(changements: ChangementsTagsMesure[]): Promise<void> {
    const evenements = changements.flatMap(
      ({ idService, idMesure, ajoutes, retires }) => [
        ...ajoutes.map(
          () => new EvenementTagMesureAjoute({ idService, idMesure })
        ),
        ...retires.map(
          () => new EvenementTagMesureRetire({ idService, idMesure })
        ),
      ]
    );
    await Promise.all(evenements.map((e) => this.busEvenements.publie(e)));
  }

  private async idsServicesEnEcriture(idUtilisateur: UUID): Promise<UUID[]> {
    const autorisations: Autorisation[] =
      await this.depotDonnees.autorisations(idUtilisateur);

    return autorisations
      .filter((a) => a.aLaPermission(ECRITURE, SECURISER))
      .map((a) => a.idService);
  }
}
