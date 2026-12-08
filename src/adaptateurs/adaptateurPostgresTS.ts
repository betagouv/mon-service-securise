import Knex from 'knex';
import { DonneesAdminOrganisations } from '../modeles/gestionOrganisations/adminOrganisations.js';
import { DonneesEntite } from '../modeles/entite.js';
import { DonneesSuperviseur } from '../modeles/superviseur.js';
import { AdaptateurChiffrement } from './adaptateurChiffrement.interface.js';
import { PersistanceTS } from './persistanceTS.interface.js';
import { DonneesNotificationTransactionnelle } from '../modeles/notificationsTransactionnelles/notificationTransactionnelle.js';
import { IdNotificationTransactionnelle } from '../referentiel.types.js';
import { NombreNotificationsParType } from '../notifications/rapportHebdomadaire.js';
import { DonneesChiffrees, UUID } from '../typesBasiques.js';
import { DonneesCleApi } from '../modeles/cleApi.js';
import { DonneesGroupeServices } from '../modeles/groupeServices.js';
import { DonneesGroupeEntites } from '../modeles/groupeEntites.js';
import { DonneesTagsMesure } from '../modeles/tagsMesure.js';

enum TABLES {
  ADMINS_ORGANISATIONS = 'admins_organisations',
  SUPERVISEURS = 'superviseurs',
  NOTIFICATIONS_TRANSACTIONNELLES = 'notifications_transactionnelles',
  CLES_API = 'cles_api',
  GROUPES_SERVICES = 'groupes_services',
  ASSOCIATION_GROUPES_SERVICES = 'groupes_services_association_aux_services',
  GROUPES_ENTITES = 'groupes_entites',
  ASSOCIATION_GROUPES_ENTITES = 'groupes_entites_association_aux_entites',
  TAGS_MESURES = 'tags_mesures',
}

export class AdaptateurPostgresTS implements PersistanceTS {
  private readonly knex: Knex.Knex;
  private readonly chiffrement: AdaptateurChiffrement;

  constructor({
    knex,
    chiffrement,
  }: {
    knex: Knex.Knex;
    chiffrement: AdaptateurChiffrement;
  }) {
    this.knex = knex;
    this.chiffrement = chiffrement;
  }

  async sauvegardeAdminOrganisations(donnees: DonneesAdminOrganisations) {
    if (donnees.entitesAdministrees.length === 0) {
      await this.knex(TABLES.ADMINS_ORGANISATIONS)
        .where('id_utilisateur', donnees.idUtilisateur)
        .delete();
      return;
    }

    const donneesAInserer = await Promise.all(
      donnees.entitesAdministrees.map(async (d) => ({
        id_utilisateur: donnees.idUtilisateur,
        siret_hash: this.chiffrement.hacheSha256(d.siret),
        donnees: await this.chiffrement.chiffre(d),
      }))
    );
    const siretsHashAConserver = donneesAInserer.map((d) => d.siret_hash);
    await this.knex(TABLES.ADMINS_ORGANISATIONS)
      .whereNotIn('siret_hash', siretsHashAConserver)
      .where('id_utilisateur', donnees.idUtilisateur)
      .delete();
    await this.knex(TABLES.ADMINS_ORGANISATIONS)
      .insert(donneesAInserer)
      .onConflict()
      .ignore();
  }

  async lisAdminOrganisations(
    idUtilisateur: UUID
  ): Promise<DonneesAdminOrganisations | undefined> {
    const chaqueLigne = await this.knex(TABLES.ADMINS_ORGANISATIONS)
      .select({ donnees: 'donnees' })
      .where({ id_utilisateur: idUtilisateur });

    if (chaqueLigne.length === 0) return undefined;

    const entitesDechiffrees = await Promise.all<DonneesEntite>(
      chaqueLigne.map((c) => this.chiffrement.dechiffre(c.donnees))
    );

    return { idUtilisateur, entitesAdministrees: entitesDechiffrees };
  }

  async tousLesAdmins(): Promise<DonneesAdminOrganisations[]> {
    const chaqueLigne: { idUtilisateur: UUID; donnees: DonneesChiffrees }[] =
      await this.knex(TABLES.ADMINS_ORGANISATIONS)
        .select({ idUtilisateur: 'id_utilisateur', donnees: 'donnees' })
        .orderBy('id_utilisateur');

    const lignesDechiffrees = await Promise.all(
      chaqueLigne.map(async ({ idUtilisateur, donnees }) => ({
        idUtilisateur,
        entite: await this.chiffrement.dechiffre<DonneesEntite>(donnees),
      }))
    );

    const entitesParAdmin = lignesDechiffrees.reduce(
      (parAdmin, { idUtilisateur, entite }) =>
        parAdmin.set(idUtilisateur, [
          ...(parAdmin.get(idUtilisateur) ?? []),
          entite,
        ]),
      new Map<UUID, DonneesEntite[]>()
    );

    return [...entitesParAdmin].map(([idUtilisateur, entitesAdministrees]) => ({
      idUtilisateur,
      entitesAdministrees,
    }));
  }

  async tousLesSuperviseurs(): Promise<DonneesSuperviseur[]> {
    const chaqueLigne: { idSuperviseur: UUID; donnees: DonneesChiffrees }[] =
      await this.knex(TABLES.SUPERVISEURS)
        .select({ idSuperviseur: 'id_superviseur', donnees: 'donnees' })
        .orderBy('id_superviseur');

    const lignesDechiffrees = await Promise.all(
      chaqueLigne.map(async ({ idSuperviseur, donnees }) => ({
        idSuperviseur,
        entite: await this.chiffrement.dechiffre<DonneesEntite>(donnees),
      }))
    );

    const entitesParSuperviseur = lignesDechiffrees.reduce(
      (parSuperviseur, { idSuperviseur, entite }) =>
        parSuperviseur.set(idSuperviseur, [
          ...(parSuperviseur.get(idSuperviseur) ?? []),
          entite,
        ]),
      new Map<UUID, DonneesEntite[]>()
    );

    return [...entitesParSuperviseur].map(
      ([idUtilisateur, entitesSupervisees]) => ({
        idUtilisateur,
        entitesSupervisees,
      })
    );
  }

  async lisSuperviseur(
    idUtilisateur: UUID
  ): Promise<DonneesSuperviseur | undefined> {
    const chaqueLigne = await this.knex(TABLES.SUPERVISEURS)
      .select({ donnees: 'donnees' })
      .where({ id_superviseur: idUtilisateur });

    if (chaqueLigne.length === 0) return undefined;

    const entitesDechiffrees = await Promise.all<DonneesEntite>(
      chaqueLigne.map((c) => this.chiffrement.dechiffre(c.donnees))
    );

    return { idUtilisateur, entitesSupervisees: entitesDechiffrees };
  }

  async estSuperviseur(idUtilisateur: UUID): Promise<boolean> {
    const uneLigne = await this.knex(TABLES.SUPERVISEURS)
      .select('id_superviseur')
      .where({ id_superviseur: idUtilisateur })
      .first();

    return uneLigne !== undefined;
  }

  async sauvegardeSuperviseur(donnees: DonneesSuperviseur): Promise<void> {
    if (donnees.entitesSupervisees.length === 0) {
      await this.supprimeSuperviseur(donnees.idUtilisateur);
      return;
    }

    const donneesAInserer = await Promise.all(
      donnees.entitesSupervisees.map(async (d) => ({
        id_superviseur: donnees.idUtilisateur,
        siret_hash: this.chiffrement.hacheSha256(d.siret),
        donnees: await this.chiffrement.chiffre(d),
      }))
    );
    const siretsHashAConserver = donneesAInserer.map((d) => d.siret_hash);
    await this.knex(TABLES.SUPERVISEURS)
      .where({ id_superviseur: donnees.idUtilisateur })
      .whereNotIn('siret_hash', siretsHashAConserver)
      .delete();
    await this.knex(TABLES.SUPERVISEURS)
      .insert(donneesAInserer)
      .onConflict()
      .ignore();
  }

  async lisSuperviseursOrganisation(
    siret: string
  ): Promise<Array<DonneesSuperviseur>> {
    const siretHache = this.chiffrement.hacheSha256(siret);
    const chaqueLigne: { idSuperviseur: UUID }[] = await this.knex(
      TABLES.SUPERVISEURS
    )
      .select({ idSuperviseur: 'id_superviseur' })
      .where({ siret_hash: siretHache });

    return Promise.all(
      chaqueLigne.map(
        ({ idSuperviseur }) =>
          this.lisSuperviseur(idSuperviseur) as unknown as DonneesSuperviseur
      )
    );
  }

  async supprimeSuperviseur(idUtilisateur: UUID): Promise<void> {
    await this.knex(TABLES.SUPERVISEURS)
      .where({ id_superviseur: idUtilisateur })
      .delete();
  }

  async lisAdminsOrganisations(
    sirets: string[]
  ): Promise<Map<string, Array<DonneesAdminOrganisations>>> {
    const siretParHash = new Map(
      sirets.map((siret) => [this.chiffrement.hacheSha256(siret), siret])
    );

    const parSiret = new Map<string, Array<DonneesAdminOrganisations>>(
      sirets.map((siret) => [siret, []])
    );
    if (sirets.length === 0) return parSiret;

    const lignesDesSirets: { idUtilisateur: UUID; siretHash: string }[] =
      await this.knex(TABLES.ADMINS_ORGANISATIONS)
        .select({ idUtilisateur: 'id_utilisateur', siretHash: 'siret_hash' })
        .whereIn('siret_hash', [...siretParHash.keys()]);

    const idsDesAdmins = [
      ...new Set(lignesDesSirets.map((l) => l.idUtilisateur)),
    ];
    const entitesParAdmin = await this.lisEntitesAdministreesPar(idsDesAdmins);

    lignesDesSirets.forEach(({ idUtilisateur, siretHash }) => {
      const siret = siretParHash.get(siretHash)!;
      parSiret.get(siret)!.push({
        idUtilisateur,
        entitesAdministrees: entitesParAdmin.get(idUtilisateur) ?? [],
      });
    });

    return parSiret;
  }

  private async lisEntitesAdministreesPar(idsDesAdmins: UUID[]) {
    const entitesParAdmin = new Map<UUID, DonneesEntite[]>();
    if (idsDesAdmins.length === 0) return entitesParAdmin;

    const lignes: { idUtilisateur: UUID; donnees: DonneesChiffrees }[] =
      await this.knex(TABLES.ADMINS_ORGANISATIONS)
        .select({ idUtilisateur: 'id_utilisateur', donnees: 'donnees' })
        .whereIn('id_utilisateur', idsDesAdmins);

    await Promise.all(
      lignes.map(async ({ idUtilisateur, donnees }) => {
        const entite: DonneesEntite = await this.chiffrement.dechiffre(donnees);
        if (!entitesParAdmin.has(idUtilisateur))
          entitesParAdmin.set(idUtilisateur, []);
        entitesParAdmin.get(idUtilisateur)!.push(entite);
      })
    );

    return entitesParAdmin;
  }

  private static mappeDonneesNotificationTransactionnelle(
    notification: DonneesNotificationTransactionnelle
  ): DonneesNotificationTransactionnelle {
    return {
      ...notification,
      metadonnees: {
        ...notification.metadonnees,
        ...('dateExpirationHomologation' in notification.metadonnees &&
          notification.metadonnees.dateExpirationHomologation && {
            dateExpirationHomologation: new Date(
              notification.metadonnees.dateExpirationHomologation
            ),
          }),
      },
    } as DonneesNotificationTransactionnelle;
  }

  async lisNotificationsDe(
    idDestinataire: UUID
  ): Promise<DonneesNotificationTransactionnelle[]> {
    const notifications: DonneesNotificationTransactionnelle[] =
      await this.knex(TABLES.NOTIFICATIONS_TRANSACTIONNELLES)
        .select({
          id: 'id',
          lue: 'lue',
          idActeur: 'id_acteur',
          idDestinataire: 'id_destinataire',
          metadonnees: 'metadonnees',
          type: 'type',
          date: 'date',
          dateExpiration: 'date_expiration',
        })
        .where({ id_destinataire: idDestinataire });

    return notifications.map((n) =>
      AdaptateurPostgresTS.mappeDonneesNotificationTransactionnelle(n)
    ) as DonneesNotificationTransactionnelle[];
  }

  async lisNotificationDe(
    idNotification: UUID,
    idDestinataire: UUID
  ): Promise<DonneesNotificationTransactionnelle | undefined> {
    const notification = await this.knex(TABLES.NOTIFICATIONS_TRANSACTIONNELLES)
      .select({
        id: 'id',
        lue: 'lue',
        idActeur: 'id_acteur',
        idDestinataire: 'id_destinataire',
        metadonnees: 'metadonnees',
        type: 'type',
        date: 'date',
        dateExpiration: 'date_expiration',
      })
      .where({ id_destinataire: idDestinataire, id: idNotification })
      .first();

    if (!notification) return undefined;
    return AdaptateurPostgresTS.mappeDonneesNotificationTransactionnelle(
      notification
    );
  }

  async lisRapportNotifications(): Promise<
    Map<UUID, NombreNotificationsParType>
  > {
    const lignes = await this.knex
      .select('idDestinataire')
      .select(this.knex.raw('json_object_agg(type, nombre) as compteurs'))
      .from(
        this.knex(TABLES.NOTIFICATIONS_TRANSACTIONNELLES)
          .select({ idDestinataire: 'id_destinataire', type: 'type' })
          .count('* as nombre')
          .where('lue', false)
          .where('date', '>', this.knex.raw("now() - interval '7 days'"))
          .where('date', '<=', this.knex.raw('clock_timestamp()'))
          .where((qb) =>
            qb
              .where('date_expiration', '>', this.knex.raw('now()'))
              .orWhereNull('date_expiration')
          )
          .groupBy('id_destinataire', 'type')
          .as('parType')
      )
      .groupBy('idDestinataire');

    return new Map<UUID, Record<IdNotificationTransactionnelle, number>>(
      lignes.map((l) => [l.idDestinataire, l.compteurs])
    );
  }

  async sauvegardeNotificationTransactionnelle(
    donnees: DonneesNotificationTransactionnelle
  ): Promise<void> {
    await this.knex(TABLES.NOTIFICATIONS_TRANSACTIONNELLES)
      .insert({
        id: donnees.id,
        lue: donnees.lue,
        id_acteur: donnees.idActeur,
        id_destinataire: donnees.idDestinataire,
        metadonnees: donnees.metadonnees,
        type: donnees.type,
        date: donnees.date,
        date_expiration: donnees.dateExpiration,
      })
      .onConflict('id')
      .merge();
  }

  async supprimeNotificationTransactionnelle(
    idNotification: UUID
  ): Promise<void> {
    await this.knex(TABLES.NOTIFICATIONS_TRANSACTIONNELLES)
      .where({ id: idNotification })
      .delete();
  }

  async supprimeNotificationsTransactionnellesDuService(
    idService: UUID
  ): Promise<void> {
    await this.knex(TABLES.NOTIFICATIONS_TRANSACTIONNELLES)
      .whereRaw("metadonnees->>'idService' = ?", [idService])
      .delete();
  }

  async supprimeNotificationsMesuresGeneralesDuService(
    idService: UUID
  ): Promise<void> {
    await this.knex(TABLES.NOTIFICATIONS_TRANSACTIONNELLES)
      .whereRaw("metadonnees->>'idService' = ?", [idService])
      .whereRaw("metadonnees->>'typeMesure' = 'generale'")
      .delete();
  }

  async lisClesApiDe(idUtilisateur: UUID): Promise<DonneesCleApi[]> {
    const lignes = await this.knex(TABLES.CLES_API)
      .select({
        id: 'id',
        idUtilisateur: 'id_utilisateur',
        prefixe: 'prefixe',
        empreinte: 'empreinte',
        dateCreation: 'date_creation',
        dateExpiration: 'date_expiration',
        dateRevocation: 'date_revocation',
      })
      .where({ id_utilisateur: idUtilisateur });

    return lignes.map(({ dateRevocation, ...ligne }): DonneesCleApi => ({
      ...ligne,
      ...(dateRevocation && { dateRevocation }),
    }));
  }

  async lisCleApiParEmpreinte(
    empreinte: string
  ): Promise<DonneesCleApi | undefined> {
    const ligne = await this.knex(TABLES.CLES_API)
      .select({
        id: 'id',
        idUtilisateur: 'id_utilisateur',
        prefixe: 'prefixe',
        empreinte: 'empreinte',
        dateCreation: 'date_creation',
        dateExpiration: 'date_expiration',
        dateRevocation: 'date_revocation',
      })
      .where({ empreinte })
      .first();

    if (!ligne) return undefined;

    if (ligne.dateRevocation === null) ligne.dateRevocation = undefined;
    return ligne;
  }

  async sauvegardeCleApi(donnees: DonneesCleApi): Promise<void> {
    await this.knex(TABLES.CLES_API)
      .insert({
        id: donnees.id,
        id_utilisateur: donnees.idUtilisateur,
        prefixe: donnees.prefixe,
        empreinte: donnees.empreinte,
        date_creation: donnees.dateCreation,
        date_expiration: donnees.dateExpiration,
        date_revocation: donnees.dateRevocation,
      })
      .onConflict('id')
      .merge();
  }

  async lisGroupesServicesDe(
    idUtilisateur: UUID
  ): Promise<DonneesGroupeServices[]> {
    const lignes: {
      id: UUID;
      donnees: DonneesChiffrees;
      idServicesAssocies: UUID[];
    }[] = await this.knex(`${TABLES.GROUPES_SERVICES} as groupe`)
      .select({ id: 'groupe.id', donnees: 'groupe.donnees' })
      .select(
        this.knex.raw(
          `coalesce(array_agg(association.id_service) filter (where association.id_service is not null), '{}') as "idServicesAssocies"`
        )
      )
      .leftJoin(
        `${TABLES.ASSOCIATION_GROUPES_SERVICES} as association`,
        'association.id_groupe',
        'groupe.id'
      )
      .where('groupe.id_utilisateur', idUtilisateur)
      .groupBy('groupe.id');

    return Promise.all(
      lignes.map(async ({ id, donnees, idServicesAssocies }) => {
        const { libelle } = await this.chiffrement.dechiffre<{
          libelle: string;
        }>(donnees);
        return { id, idUtilisateur, libelle, idServicesAssocies };
      })
    );
  }

  async sauvegardeGroupeServices(
    donnees: DonneesGroupeServices
  ): Promise<void> {
    await this.knex(TABLES.GROUPES_SERVICES)
      .insert({
        id: donnees.id,
        id_utilisateur: donnees.idUtilisateur,
        donnees: await this.chiffrement.chiffre({ libelle: donnees.libelle }),
      })
      .onConflict('id')
      .merge();
  }

  async supprimeGroupeServices(idGroupe: UUID): Promise<void> {
    await this.knex(TABLES.GROUPES_SERVICES).where({ id: idGroupe }).delete();
    await this.knex(TABLES.ASSOCIATION_GROUPES_SERVICES)
      .where({ id_groupe: idGroupe })
      .delete();
  }

  async associeServicesAuGroupe(
    idGroupe: UUID,
    idsServices: UUID[]
  ): Promise<void> {
    await Promise.all(
      idsServices.map((idService) =>
        this.knex(TABLES.ASSOCIATION_GROUPES_SERVICES)
          .insert({
            id_groupe: idGroupe,
            id_service: idService,
          })
          .onConflict()
          .ignore()
      )
    );
  }

  async supprimeAssociationServicesAuGroupe(
    idGroupe: UUID,
    idsServices: UUID[]
  ): Promise<void> {
    await Promise.all(
      idsServices.map((idService) =>
        this.knex(TABLES.ASSOCIATION_GROUPES_SERVICES).delete().where({
          id_groupe: idGroupe,
          id_service: idService,
        })
      )
    );
  }

  async lisGroupesEntitesDe(
    idUtilisateur: UUID,
    siretsDuPerimetre: string[]
  ): Promise<DonneesGroupeEntites[]> {
    const siretParHash = new Map(
      siretsDuPerimetre.map((siret) => [
        this.chiffrement.hacheSha256(siret),
        siret,
      ])
    );

    const lignes: {
      id: UUID;
      donnees: DonneesChiffrees;
      siretsHashAssocies: string[];
    }[] = await this.knex(`${TABLES.GROUPES_ENTITES} as groupe`)
      .select({ id: 'groupe.id', donnees: 'groupe.donnees' })
      .select(
        this.knex.raw(
          `coalesce(array_agg(association.siret_hash) filter (where association.siret_hash is not null), '{}') as "siretsHashAssocies"`
        )
      )
      .leftJoin(
        `${TABLES.ASSOCIATION_GROUPES_ENTITES} as association`,
        'association.id_groupe',
        'groupe.id'
      )
      .where('groupe.id_utilisateur', idUtilisateur)
      .groupBy('groupe.id');

    return Promise.all(
      lignes.map(async ({ id, donnees, siretsHashAssocies }) => {
        const { libelle } = await this.chiffrement.dechiffre<{
          libelle: string;
        }>(donnees);
        const siretsAssocies = siretsHashAssocies
          .filter((hash) => siretParHash.has(hash))
          .map((hash) => siretParHash.get(hash)!);
        return { id, idUtilisateur, libelle, siretsAssocies };
      })
    );
  }

  async sauvegardeGroupeEntites(donnees: DonneesGroupeEntites): Promise<void> {
    await this.knex(TABLES.GROUPES_ENTITES)
      .insert({
        id: donnees.id,
        id_utilisateur: donnees.idUtilisateur,
        donnees: await this.chiffrement.chiffre({ libelle: donnees.libelle }),
      })
      .onConflict('id')
      .merge();
  }

  async associeEntitesAuGroupe(
    idGroupe: UUID,
    sirets: string[]
  ): Promise<void> {
    await Promise.all(
      sirets.map((siret) =>
        this.knex(TABLES.ASSOCIATION_GROUPES_ENTITES)
          .insert({
            id_groupe: idGroupe,
            siret_hash: this.chiffrement.hacheSha256(siret),
          })
          .onConflict()
          .ignore()
      )
    );
  }

  async supprimeAssociationEntitesAuGroupe(
    idGroupe: UUID,
    sirets: string[]
  ): Promise<void> {
    await this.knex(TABLES.ASSOCIATION_GROUPES_ENTITES)
      .where('id_groupe', idGroupe)
      .whereIn(
        'siret_hash',
        sirets.map((siret) => this.chiffrement.hacheSha256(siret))
      )
      .delete();
  }

  async supprimeGroupeEntites(idGroupe: UUID): Promise<void> {
    await this.knex(TABLES.GROUPES_ENTITES).where({ id: idGroupe }).delete();
    await this.knex(TABLES.ASSOCIATION_GROUPES_ENTITES)
      .where({ id_groupe: idGroupe })
      .delete();
  }

  async lisTagsMesuresDesServices(
    idsServices: UUID[]
  ): Promise<DonneesTagsMesure[]> {
    if (idsServices.length === 0) return [];

    return this.knex(TABLES.TAGS_MESURES)
      .select({ idMesure: 'id_mesure', tags: 'tags' })
      .whereIn('id_service', idsServices);
  }

  async sauvegardeTagsMesures(
    idService: UUID,
    donnees: DonneesTagsMesure[]
  ): Promise<void> {
    if (donnees.length === 0) return;

    await this.knex(TABLES.TAGS_MESURES)
      .insert(
        donnees.map(({ idMesure, tags }) => ({
          id_service: idService,
          id_mesure: idMesure,
          tags: JSON.stringify(tags),
        }))
      )
      .onConflict(['id_service', 'id_mesure'])
      .merge();
  }
}
