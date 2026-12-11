import { DonneesAdminOrganisations } from '../modeles/gestionOrganisations/adminOrganisations.js';
import { DonneesSuperviseur } from '../modeles/superviseur.js';
import { UUID } from '../typesBasiques.js';
import { DonneesNotificationTransactionnelle } from '../modeles/notificationsTransactionnelles/notificationTransactionnelle.js';
import { NombreNotificationsParType } from '../notifications/rapportHebdomadaire.js';
import { DonneesCleApi } from '../modeles/cleApi.js';
import { DonneesGroupeServices } from '../modeles/groupeServices.js';
import { DonneesGroupeEntites } from '../modeles/groupeEntites.js';
import { DonneesTagsMesure } from '../modeles/tagsMesure.js';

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
  lisSuperviseur: (
    idUtilisateur: UUID
  ) => Promise<DonneesSuperviseur | undefined>;
  estSuperviseur: (idUtilisateur: UUID) => Promise<boolean>;
  sauvegardeSuperviseur: (donnees: DonneesSuperviseur) => Promise<void>;
  lisSuperviseursOrganisation: (
    siret: string
  ) => Promise<Array<DonneesSuperviseur>>;
  supprimeSuperviseur: (idUtilisateur: UUID) => Promise<void>;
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
  lisTagsMesuresDesServices: (
    idsServices: UUID[]
  ) => Promise<DonneesTagsMesure[]>;
  sauvegardeTagsMesures: (
    idService: UUID,
    donnees: DonneesTagsMesure[]
  ) => Promise<void>;
  tousLesAdmins: () => Promise<DonneesAdminOrganisations[]>;
  tousLesSuperviseurs: () => Promise<DonneesSuperviseur[]>;
}
