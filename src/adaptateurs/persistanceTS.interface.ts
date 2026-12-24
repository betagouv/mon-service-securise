import { DonneesAdminOrganisations } from '../modeles/gestionOrganisations/adminOrganisations.js';
import { UUID } from '../typesBasiques.js';
import { DonneesNotificationTransactionnelle } from '../modeles/notificationsTransactionnelles/notificationTransactionnelle.js';
import { NombreNotificationsParType } from '../notifications/rapportHebdomadaire.js';
import { DonneesCleApi } from '../modeles/cleApi.js';
import { DonneesGroupeServices } from '../modeles/groupeServices.js';
import { DonneesGroupeEntites } from '../modeles/groupeEntites.js';
import { TagDetaille } from '../modeles/tagsMesure.types.js';
import { DonneesTagsDuService } from '../modeles/tagsDuService.js';
import {
  DonneesEvolutionIndiceCyber,
  PointEvolutionIndiceCyber,
} from '../modeles/evolutionIndiceCyber.types.js';

export interface PersistanceTS {
  lisAdminOrganisations: (
    idUtilisateur: UUID
  ) => Promise<DonneesAdminOrganisations | undefined>;
  lisAdminsOrganisations: (
    sirets: string[]
  ) => Promise<Map<string, Array<DonneesAdminOrganisations>>>;
  sauvegardeAdminOrganisations: (
    donnees: DonneesAdminOrganisations
  ) => Promise<void>;
  lisNotificationDe: (
    idNotification: UUID,
    idDestinataire: UUID
  ) => Promise<DonneesNotificationTransactionnelle | undefined>;
  lisNotificationsDe: (
    idDestinataire: UUID
  ) => Promise<DonneesNotificationTransactionnelle[]>;
  lisRapportNotifications: () => Promise<Map<UUID, NombreNotificationsParType>>;
  sauvegardeNotificationTransactionnelle: (
    donnees: DonneesNotificationTransactionnelle
  ) => Promise<void>;
  supprimeNotificationTransactionnelle: (idNotification: UUID) => Promise<void>;
  supprimeNotificationsTransactionnellesDuService: (
    idService: UUID
  ) => Promise<void>;
  supprimeNotificationsMesuresGeneralesDuService: (
    idService: UUID
  ) => Promise<void>;
  lisClesApiDe: (idUtilisateur: UUID) => Promise<DonneesCleApi[]>;
  lisCleApiParEmpreinte: (
    empreinte: string
  ) => Promise<DonneesCleApi | undefined>;
  sauvegardeCleApi: (donnees: DonneesCleApi) => Promise<void>;
  lisGroupesServicesDe: (
    idUtilisateur: UUID
  ) => Promise<DonneesGroupeServices[]>;
  sauvegardeGroupeServices: (donnees: DonneesGroupeServices) => Promise<void>;
  supprimeGroupeServices: (idGroupe: UUID) => Promise<void>;
  associeServicesAuGroupe: (
    idGroupe: UUID,
    idsServices: UUID[]
  ) => Promise<void>;
  supprimeAssociationServicesAuGroupe: (
    idGroupe: UUID,
    idsServices: UUID[]
  ) => Promise<void>;
  lisGroupesEntitesDe: (
    idUtilisateur: UUID,
    siretsDuPerimetre: string[]
  ) => Promise<DonneesGroupeEntites[]>;
  sauvegardeGroupeEntites: (donnees: DonneesGroupeEntites) => Promise<void>;
  supprimeGroupeEntites: (idGroupe: UUID) => Promise<void>;
  associeEntitesAuGroupe: (idGroupe: UUID, sirets: string[]) => Promise<void>;
  supprimeAssociationEntitesAuGroupe: (
    idGroupe: UUID,
    sirets: string[]
  ) => Promise<void>;
  lisTagsDesServices: (idsServices: UUID[]) => Promise<DonneesTagsDuService[]>;
  sauvegardeTagsDesServices: (donnees: DonneesTagsDuService[]) => Promise<void>;
  lisTagsDetaillesDesServices: (idsServices: UUID[]) => Promise<TagDetaille[]>;
  tousLesAdmins: () => Promise<DonneesAdminOrganisations[]>;
  lisDernierIndiceCyber: (
    idService: UUID
  ) => Promise<DonneesEvolutionIndiceCyber | undefined>;
  lisEvolutionsIndiceCyber: (
    idService: UUID
  ) => Promise<PointEvolutionIndiceCyber[]>;
  sauvegardeNouvelIndiceCyber: (
    donnees: DonneesEvolutionIndiceCyber
  ) => Promise<void>;
}
