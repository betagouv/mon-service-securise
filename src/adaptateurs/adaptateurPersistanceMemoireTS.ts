import { UUID } from '../typesBasiques.js';
import { DonneesAdminOrganisations } from '../modeles/gestionOrganisations/adminOrganisations.js';
import { PersistanceTS } from './persistanceTS.interface.js';
import { DonneesNotificationTransactionnelle } from '../modeles/notificationsTransactionnelles/notificationTransactionnelle.js';
import { NombreNotificationsParType } from '../notifications/rapportHebdomadaire.js';
import { IdNotificationTransactionnelle } from '../referentiel.types.js';
import { DonneesCleApi } from '../modeles/cleApi.js';
import { DonneesGroupeServices } from '../modeles/groupeServices.js';
import { DonneesGroupeEntites } from '../modeles/groupeEntites.js';
import { DonneesTagsMesure } from '../modeles/tagsMesure.js';
import { TagDetaille } from '../modeles/tagsMesure.types.js';
import { DonneesTagsDuService } from '../modeles/tagsDuService.js';
import {
  DonneesEvolutionIndiceCyber,
  PointEvolutionIndiceCyber,
} from '../modeles/evolutionIndiceCyber.types.js';

type DonneesPersistanceMemoire = {
  adminsOrganisations: DonneesAdminOrganisations[];
  notificationsTransactionnelles: DonneesNotificationTransactionnelle[];
  clesApi: DonneesCleApi[];
  groupesServices: DonneesGroupeServices[];
  groupesEntites: DonneesGroupeEntites[];
  tagsMesures: Map<UUID, DonneesTagsMesure[]>;
  evolutionsIndiceCyber: Array<DonneesEvolutionIndiceCyber & { date: Date }>;
};

export class AdaptateurPersistanceMemoireTS implements PersistanceTS {
  private readonly donnees: DonneesPersistanceMemoire = {
    adminsOrganisations: [],
    notificationsTransactionnelles: [],
    clesApi: [],
    groupesServices: [],
    groupesEntites: [],
    tagsMesures: new Map<UUID, DonneesTagsMesure[]>(),
    evolutionsIndiceCyber: [],
  };

  constructor(donnees?: Partial<DonneesPersistanceMemoire>) {
    if (donnees)
      this.donnees = {
        adminsOrganisations: donnees.adminsOrganisations ?? [],
        notificationsTransactionnelles:
          donnees.notificationsTransactionnelles ?? [],
        clesApi: donnees.clesApi ?? [],
        groupesServices: donnees.groupesServices ?? [],
        groupesEntites: donnees.groupesEntites ?? [],
        tagsMesures: donnees.tagsMesures ?? new Map(),
        evolutionsIndiceCyber: donnees.evolutionsIndiceCyber ?? [],
      };
  }

  async lisAdminOrganisations(
    idUtilisateur: UUID
  ): Promise<DonneesAdminOrganisations | undefined> {
    return this.donnees.adminsOrganisations.find(
      (a) => a.idUtilisateur === idUtilisateur
    );
  }

  async lisAdminsOrganisations(
    sirets: string[]
  ): Promise<Map<string, Array<DonneesAdminOrganisations>>> {
    return new Map(
      sirets.map((siret) => [
        siret,
        this.donnees.adminsOrganisations.filter((a) =>
          a.entitesAdministrees.map((e) => e.siret).includes(siret)
        ),
      ])
    );
  }

  async tousLesAdmins(): Promise<DonneesAdminOrganisations[]> {
    return structuredClone(this.donnees.adminsOrganisations);
  }

  async sauvegardeAdminOrganisations(
    donnees: DonneesAdminOrganisations
  ): Promise<void> {
    this.donnees.adminsOrganisations = this.donnees.adminsOrganisations.filter(
      (d) => d.idUtilisateur !== donnees.idUtilisateur
    );
    this.donnees.adminsOrganisations.push(donnees);
  }

  async lisNotificationsDe(
    idDestinataire: UUID
  ): Promise<DonneesNotificationTransactionnelle[]> {
    return this.donnees.notificationsTransactionnelles.filter(
      (n) => n.idDestinataire === idDestinataire
    );
  }

  async lisNotificationDe(
    idNotification: UUID,
    idDestinataire: UUID
  ): Promise<DonneesNotificationTransactionnelle | undefined> {
    return this.donnees.notificationsTransactionnelles.find(
      (n) => n.idDestinataire === idDestinataire && n.id === idNotification
    );
  }

  async lisRapportNotifications(): Promise<
    Map<UUID, NombreNotificationsParType>
  > {
    const ilYA7Jours = new Date();
    ilYA7Jours.setDate(ilYA7Jours.getDate() - 7);

    const toutesNotifications =
      this.donnees.notificationsTransactionnelles.filter(
        (n) => !n.lue && ilYA7Jours < n.date && n.date < new Date()
      );

    const parDestinataire = Map.groupBy(
      toutesNotifications,
      (n) => n.idDestinataire
    );

    return new Map<UUID, Record<IdNotificationTransactionnelle, number>>(
      [...parDestinataire].map(([idDestinataire, notifications]) => [
        idDestinataire,
        notifications.reduce(
          (compteurs, n) => ({
            ...compteurs,
            [n.type]: (compteurs[n.type] ?? 0) + 1,
          }),
          {} as Record<IdNotificationTransactionnelle, number>
        ),
      ])
    );
  }

  async sauvegardeNotificationTransactionnelle(
    donnees: DonneesNotificationTransactionnelle
  ) {
    const indiceExistant =
      this.donnees.notificationsTransactionnelles.findIndex(
        (n) => n.id === donnees.id
      );

    if (indiceExistant !== -1)
      this.donnees.notificationsTransactionnelles[indiceExistant] = donnees;
    else this.donnees.notificationsTransactionnelles.push(donnees);
  }

  async supprimeNotificationTransactionnelle(idNotification: UUID) {
    this.donnees.notificationsTransactionnelles =
      this.donnees.notificationsTransactionnelles.filter(
        (n) => n.id !== idNotification
      );
  }

  async supprimeNotificationsTransactionnellesDuService(
    idService: UUID
  ): Promise<void> {
    this.donnees.notificationsTransactionnelles =
      this.donnees.notificationsTransactionnelles.filter(
        (n) => n.metadonnees.idService !== idService
      );
  }

  async supprimeNotificationsMesuresGeneralesDuService(
    idService: UUID
  ): Promise<void> {
    const estMesureGeneraleDuService = (
      n: DonneesNotificationTransactionnelle
    ) =>
      n.metadonnees.idService === idService &&
      'typeMesure' in n.metadonnees &&
      n.metadonnees.typeMesure === 'generale';

    this.donnees.notificationsTransactionnelles =
      this.donnees.notificationsTransactionnelles.filter(
        (n) => !estMesureGeneraleDuService(n)
      );
  }

  async lisClesApiDe(idUtilisateur: UUID): Promise<DonneesCleApi[]> {
    return this.donnees.clesApi.filter(
      (c) => c.idUtilisateur === idUtilisateur
    );
  }

  async lisCleApiParEmpreinte(
    empreinte: string
  ): Promise<DonneesCleApi | undefined> {
    return this.donnees.clesApi.find((c) => c.empreinte === empreinte);
  }

  async sauvegardeCleApi(donnees: DonneesCleApi): Promise<void> {
    this.donnees.clesApi = this.donnees.clesApi.filter(
      (c) => c.id !== donnees.id
    );
    this.donnees.clesApi.push(donnees);
  }

  async lisGroupesServicesDe(
    idUtilisateur: UUID
  ): Promise<DonneesGroupeServices[]> {
    return this.donnees.groupesServices
      .filter((c) => c.idUtilisateur === idUtilisateur)
      .map((c) => ({ ...c }));
  }

  async sauvegardeGroupeServices(
    donnees: DonneesGroupeServices
  ): Promise<void> {
    await this.supprimeGroupeServices(donnees.id);
    this.donnees.groupesServices.push({ ...donnees });
  }

  async supprimeGroupeServices(idGroupe: UUID): Promise<void> {
    this.donnees.groupesServices = this.donnees.groupesServices.filter(
      (c) => c.id !== idGroupe
    );
  }

  async associeServicesAuGroupe(
    idGroupe: UUID,
    idsServices: UUID[]
  ): Promise<void> {
    const index = this.donnees.groupesServices.findIndex(
      (g) => g.id === idGroupe
    );
    if (index === -1) {
      return;
    }
    this.donnees.groupesServices[index].idServicesAssocies = [
      ...new Set([
        ...this.donnees.groupesServices[index].idServicesAssocies,
        ...idsServices,
      ]),
    ];
  }

  async supprimeAssociationServicesAuGroupe(
    idGroupe: UUID,
    idsServices: UUID[]
  ): Promise<void> {
    const index = this.donnees.groupesServices.findIndex(
      (g) => g.id === idGroupe
    );
    if (index === -1) {
      return;
    }
    this.donnees.groupesServices[index].idServicesAssocies =
      this.donnees.groupesServices[index].idServicesAssocies.filter(
        (id) => !idsServices.includes(id)
      );
  }

  async lisGroupesEntitesDe(
    idUtilisateur: UUID,
    siretsDuPerimetre: string[]
  ): Promise<DonneesGroupeEntites[]> {
    return this.donnees.groupesEntites
      .filter((g) => g.idUtilisateur === idUtilisateur)
      .map((g) => ({
        ...g,
        siretsAssocies: g.siretsAssocies.filter((siret) =>
          siretsDuPerimetre.includes(siret)
        ),
      }));
  }

  async sauvegardeGroupeEntites(donnees: DonneesGroupeEntites): Promise<void> {
    const existant = this.donnees.groupesEntites.find(
      (g) => g.id === donnees.id
    );
    await this.supprimeGroupeEntites(donnees.id);
    this.donnees.groupesEntites.push({
      ...donnees,
      siretsAssocies: existant?.siretsAssocies ?? [],
    });
  }

  async associeEntitesAuGroupe(
    idGroupe: UUID,
    sirets: string[]
  ): Promise<void> {
    const groupe = this.donnees.groupesEntites.find((g) => g.id === idGroupe);
    if (!groupe) return;

    groupe.siretsAssocies = [...new Set([...groupe.siretsAssocies, ...sirets])];
  }

  async supprimeAssociationEntitesAuGroupe(
    idGroupe: UUID,
    sirets: string[]
  ): Promise<void> {
    const groupe = this.donnees.groupesEntites.find((g) => g.id === idGroupe);
    if (!groupe) return;

    groupe.siretsAssocies = groupe.siretsAssocies.filter(
      (siret) => !sirets.includes(siret)
    );
  }

  async supprimeGroupeEntites(idGroupe: UUID): Promise<void> {
    this.donnees.groupesEntites = this.donnees.groupesEntites.filter(
      (g) => g.id !== idGroupe
    );
  }

  async lisTagsDesServices(
    idsServices: UUID[]
  ): Promise<DonneesTagsDuService[]> {
    return idsServices
      .filter((idService) => this.donnees.tagsMesures.has(idService))
      .map((idService) => ({
        idService,
        mesures: this.donnees.tagsMesures.get(idService)!,
      }));
  }

  async sauvegardeTagsDesServices(
    donnees: DonneesTagsDuService[]
  ): Promise<void> {
    donnees
      .filter(({ mesures }) => mesures.length > 0)
      .forEach(({ idService, mesures }) => {
        const idsMesuresSauvegardees = mesures.map((m) => m.idMesure);
        const autresMesures = (
          this.donnees.tagsMesures.get(idService) ?? []
        ).filter((m) => !idsMesuresSauvegardees.includes(m.idMesure));
        this.donnees.tagsMesures.set(idService, [...autresMesures, ...mesures]);
      });
  }

  async lisTagsDetaillesDesServices(
    idsServices: UUID[]
  ): Promise<TagDetaille[]> {
    const detailsParTag = new Map<string, TagDetaille>();

    (await this.lisTagsDesServices(idsServices)).forEach(
      ({ idService, mesures }) =>
        mesures.forEach(({ tags }) =>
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
          })
        )
    );

    return [...detailsParTag.values()];
  }

  async lisDernierIndiceCyber(
    idService: UUID
  ): Promise<DonneesEvolutionIndiceCyber | undefined> {
    const derniere = this.evolutionsIndiceCyberDuService(idService).at(-1);
    if (!derniere) return undefined;

    const { indiceCyber, indiceCyberPersonnalise, mesuresParStatut } = derniere;
    return {
      idService,
      indiceCyber,
      indiceCyberPersonnalise,
      mesuresParStatut,
    };
  }

  async lisEvolutionsIndiceCyber(
    idService: UUID
  ): Promise<PointEvolutionIndiceCyber[]> {
    return this.evolutionsIndiceCyberDuService(idService).map(
      ({ date, indiceCyber, indiceCyberPersonnalise, mesuresParStatut }) => ({
        date,
        indiceCyber,
        indiceCyberPersonnalise,
        mesuresParStatut,
      })
    );
  }

  private evolutionsIndiceCyberDuService(idService: UUID) {
    return this.donnees.evolutionsIndiceCyber
      .filter((e) => e.idService === idService)
      .sort((a, b) => a.date.getTime() - b.date.getTime());
  }

  async sauvegardeNouvelIndiceCyber(
    donnees: DonneesEvolutionIndiceCyber
  ): Promise<void> {
    this.donnees.evolutionsIndiceCyber.push({ ...donnees, date: new Date() });
  }
}
