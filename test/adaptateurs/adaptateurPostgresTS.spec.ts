import Knex from 'knex';
import ClientPgLite from 'knex-pglite';
import 'tsx/esm'; // Pour que `knex.migrate.latest()` s'exécute dans un écosytème où il comprend typescript. Car dans les tests, `tsc` ne s'exécute jamais.
import { unUUID, unUUIDRandom } from '../constructeurs/UUID.ts';
import { UUID } from '../../src/typesBasiques.ts';
import { AdaptateurPostgresTS } from '../../src/adaptateurs/adaptateurPostgresTS.ts';
import { unAdaptateurChiffrementQuiWrap } from '../mocks/adaptateurChiffrementQuiWrap.ts';
import { PersistanceTS } from '../../src/adaptateurs/persistanceTS.interface.js';
import {
  DonneesNotificationTransactionnelle,
  MetadonneesNotificationExpirationHomologation,
} from '../../src/modeles/notificationsTransactionnelles/notificationTransactionnelle.ts';
import { DonneesCleApi } from '../../src/modeles/cleApi.ts';
import { DonneesGroupeServices } from '../../src/modeles/groupeServices.ts';
import { DonneesGroupeEntites } from '../../src/modeles/groupeEntites.ts';
import { DonneesEntite } from '../../src/modeles/entite.ts';
import { DonneesTagsMesure } from '../../src/modeles/tagsMesure.ts';

describe("L'adaptateur persistance Postgres", () => {
  let knex: Knex.Knex;
  let trx: Knex.Knex.Transaction;
  let persistance: PersistanceTS;
  const chiffrement = unAdaptateurChiffrementQuiWrap();

  const uneCleApi = (donnees: Partial<DonneesCleApi> = {}): DonneesCleApi => ({
    id: unUUIDRandom(),
    idUtilisateur: unUUIDRandom(),
    prefixe: '7f3a91c4',
    empreinte: `empreinte-${unUUIDRandom()}`,
    dateCreation: new Date('2026-09-01T08:00:00Z'),
    dateExpiration: new Date('2027-09-01T08:00:00Z'),
    ...donnees,
  });

  const unGroupeServices = (
    donnees: Partial<DonneesGroupeServices> = {}
  ): DonneesGroupeServices => ({
    id: unUUIDRandom(),
    idUtilisateur: unUUIDRandom(),
    libelle: 'Métier',
    idServicesAssocies: [],
    ...donnees,
  });

  const unGroupeEntites = (
    donnees: Partial<DonneesGroupeEntites> = {}
  ): DonneesGroupeEntites => ({
    id: unUUIDRandom(),
    idUtilisateur: unUUIDRandom(),
    libelle: 'Région Nord',
    siretsAssocies: [],
    ...donnees,
  });

  const ajouteAdminSur = async (idAdmin: string, entite: DonneesEntite) => {
    await trx.table('admins_organisations').insert({
      id_utilisateur: idAdmin,
      siret_hash: chiffrement.hacheSha256(entite.siret),
      donnees: await chiffrement.chiffre(entite),
    });
  };

  const ajouteSuperviseurSur = async (
    idSuperviseur: string,
    entite: DonneesEntite
  ) => {
    await trx.table('superviseurs').insert({
      id_superviseur: idSuperviseur,
      siret_hash: chiffrement.hacheSha256(entite.siret),
      donnees: await chiffrement.chiffre(entite),
    });
  };

  const insereUneNotification = async (
    donnees: Partial<DonneesNotificationTransactionnelle>
  ) => {
    await trx.table('notifications_transactionnelles').insert({
      id: donnees.id ?? unUUIDRandom(),
      lue: donnees.lue ?? false,
      id_acteur: donnees.idActeur ?? unUUIDRandom(),
      id_destinataire: donnees.idDestinataire ?? unUUIDRandom(),
      metadonnees: donnees.metadonnees ?? { proprietes: 42 },
      type: donnees.type ?? 'mentionDansMesure',
      date: donnees.date ?? new Date(),
      date_expiration: donnees.dateExpiration,
    });
  };

  beforeAll(async () => {
    knex = Knex({ client: ClientPgLite, dialect: 'postgres', connection: {} });
    await knex.migrate.latest();
  });

  beforeEach(async () => {
    trx = await knex.transaction();
    persistance = new AdaptateurPostgresTS({ knex: trx, chiffrement });
  });

  afterEach(async () => {
    await trx.rollback();
  });

  afterAll(async () => {
    await knex.destroy();
  });

  describe("sur demande de lecture d'un admin d'organisations", () => {
    it("retourne `undefined` s'il n'existe pas", async () => {
      const admin = await persistance.lisAdminOrganisations(unUUIDRandom());

      expect(admin).toBeUndefined();
    });

    it("peut lire un admin d'organisations chiffré", async () => {
      const idAdmin = unUUIDRandom();
      const donneesEntite = { nom: 'nom', siret: 'siret', departement: '75' };
      await trx.table('admins_organisations').insert({
        id_utilisateur: idAdmin,
        siret_hash: 'SIRET-HACHÉ',
        donnees: await chiffrement.chiffre(donneesEntite),
      });

      const admin = await persistance.lisAdminOrganisations(idAdmin);

      expect(admin).toEqual({
        idUtilisateur: idAdmin,
        entitesAdministrees: [donneesEntite],
      });
    });
  });

  describe("sur demande de lecture des superviseurs d'une organisation", () => {
    it("retourne une liste vide s'il n'en existe pas", async () => {
      const superviseurs =
        await persistance.lisSuperviseursOrganisation('siret-inconnu');

      expect(superviseurs).toEqual([]);
    });

    it('peut lire des superviseurs chiffrés', async () => {
      const idSuperviseur1 = unUUIDRandom();
      const idSuperviseur2 = unUUIDRandom();
      const entite1 = { nom: 'nom', siret: 'SIRET', departement: '75' };
      const entite2 = { nom: 'nom2', siret: 'SIRET2', departement: '75' };
      const siretHash = chiffrement.hacheSha256('SIRET');
      await trx.table('superviseurs').insert({
        id_superviseur: idSuperviseur1,
        siret_hash: siretHash,
        donnees: await chiffrement.chiffre(entite1),
      });
      await trx.table('superviseurs').insert({
        id_superviseur: idSuperviseur2,
        siret_hash: siretHash,
        donnees: await chiffrement.chiffre(entite1),
      });
      await trx.table('superviseurs').insert({
        id_superviseur: idSuperviseur2,
        siret_hash: chiffrement.hacheSha256('SIRET2'),
        donnees: await chiffrement.chiffre(entite2),
      });

      const superviseurs =
        await persistance.lisSuperviseursOrganisation('SIRET');

      const s1 = superviseurs.find((s) => s.idUtilisateur === idSuperviseur1);
      const s2 = superviseurs.find((s) => s.idUtilisateur === idSuperviseur2);
      expect(superviseurs).toHaveLength(2);
      expect(s1).toEqual({
        idUtilisateur: idSuperviseur1,
        entitesSupervisees: [entite1],
      });
      expect(s2).toEqual({
        idUtilisateur: idSuperviseur2,
        entitesSupervisees: [entite1, entite2],
      });
    });
  });

  describe('sur demande de lecture des admins de plusieurs organisations', () => {
    const entiteA = { nom: 'entiteA', siret: 'SIRET-A', departement: '75' };
    const entiteB = { nom: 'entiteB', siret: 'SIRET-B', departement: '44' };

    it('associe à chaque SIRET demandé ses admins', async () => {
      const idAdmin1 = unUUIDRandom();
      const idAdmin2 = unUUIDRandom();
      await ajouteAdminSur(idAdmin1, entiteA);
      await ajouteAdminSur(idAdmin2, entiteB);

      const parSiret = await persistance.lisAdminsOrganisations([
        'SIRET-A',
        'SIRET-B',
      ]);

      expect(parSiret.get('SIRET-A')).toEqual([
        { idUtilisateur: idAdmin1, entitesAdministrees: [entiteA] },
      ]);
      expect(parSiret.get('SIRET-B')).toEqual([
        { idUtilisateur: idAdmin2, entitesAdministrees: [entiteB] },
      ]);
    });

    it("donne tout le périmètre d'un admin, pas seulement les SIRET demandés", async () => {
      const idAdmin = unUUIDRandom();
      await ajouteAdminSur(idAdmin, entiteA);
      await ajouteAdminSur(idAdmin, entiteB);

      const parSiret = await persistance.lisAdminsOrganisations(['SIRET-A']);

      expect(parSiret.get('SIRET-A')![0].entitesAdministrees).toEqual([
        entiteA,
        entiteB,
      ]);
    });

    it('associe une liste vide à un SIRET sans admin', async () => {
      const parSiret = await persistance.lisAdminsOrganisations([
        'SIRET-INCONNU',
      ]);

      expect(parSiret.get('SIRET-INCONNU')).toEqual([]);
    });

    it('ne lit rien si aucun SIRET est demandé', async () => {
      const idAdmin = unUUIDRandom();
      await ajouteAdminSur(idAdmin, entiteA);

      const parSiret = await persistance.lisAdminsOrganisations([]);

      expect(parSiret.size).toBe(0);
    });

    it('associe à un même SIRET tous ses admins', async () => {
      const idAdmin1 = unUUIDRandom();
      const idAdmin2 = unUUIDRandom();
      await ajouteAdminSur(idAdmin1, entiteA);
      await ajouteAdminSur(idAdmin2, entiteA);
      await ajouteAdminSur(idAdmin2, entiteB);

      const parSiret = await persistance.lisAdminsOrganisations(['SIRET-A']);

      expect(parSiret.get('SIRET-A')).toEqual([
        { idUtilisateur: idAdmin1, entitesAdministrees: [entiteA] },
        { idUtilisateur: idAdmin2, entitesAdministrees: [entiteA, entiteB] },
      ]);
    });
  });

  describe('sur demande de lecture de tous les admins', () => {
    const entiteA = { nom: 'entiteA', siret: 'SIRET-A', departement: '75' };
    const entiteB = { nom: 'entiteB', siret: 'SIRET-B', departement: '44' };

    it("retourne une liste vide s'il n'existe aucun admin", async () => {
      const admins = await persistance.tousLesAdmins();

      expect(admins).toEqual([]);
    });

    it('retourne chaque admin avec toutes ses entités administrées déchiffrées', async () => {
      const idAdmin1 = unUUID('a');
      const idAdmin2 = unUUID('b');
      await ajouteAdminSur(idAdmin2, entiteA);
      await ajouteAdminSur(idAdmin1, entiteA);
      await ajouteAdminSur(idAdmin2, entiteB);

      const admins = await persistance.tousLesAdmins();

      expect(admins).toEqual([
        { idUtilisateur: idAdmin1, entitesAdministrees: [entiteA] },
        { idUtilisateur: idAdmin2, entitesAdministrees: [entiteA, entiteB] },
      ]);
    });
  });

  describe('sur demande de lecture de tous les superviseurs', () => {
    const entiteA = { nom: 'entiteA', siret: 'SIRET-A', departement: '75' };
    const entiteB = { nom: 'entiteB', siret: 'SIRET-B', departement: '44' };

    it("retourne une liste vide s'il n'existe aucun superviseur", async () => {
      const superviseurs = await persistance.tousLesSuperviseurs();

      expect(superviseurs).toEqual([]);
    });

    it('retourne chaque superviseur avec toutes ses entités supervisées déchiffrées', async () => {
      const idSuperviseur1 = unUUID('a');
      const idSuperviseur2 = unUUID('b');
      await ajouteSuperviseurSur(idSuperviseur2, entiteA);
      await ajouteSuperviseurSur(idSuperviseur1, entiteA);
      await ajouteSuperviseurSur(idSuperviseur2, entiteB);

      const superviseurs = await persistance.tousLesSuperviseurs();

      expect(superviseurs).toEqual([
        { idUtilisateur: idSuperviseur1, entitesSupervisees: [entiteA] },
        {
          idUtilisateur: idSuperviseur2,
          entitesSupervisees: [entiteA, entiteB],
        },
      ]);
    });
  });

  describe("sur demande de lecture d'un superviseur", () => {
    it("retourne `undefined` s'il n'existe pas", async () => {
      const superviseur = await persistance.lisSuperviseur(unUUIDRandom());

      expect(superviseur).toBeUndefined();
    });

    it('peut lire un superviseur chiffré', async () => {
      const idSuperviseur = unUUIDRandom();
      const donneesEntite = { nom: 'nom', siret: 'siret', departement: '75' };
      await trx.table('superviseurs').insert({
        id_superviseur: idSuperviseur,
        siret_hash: chiffrement.hacheSha256('siret'),
        donnees: await chiffrement.chiffre(donneesEntite),
      });

      const superviseur = await persistance.lisSuperviseur(idSuperviseur);

      expect(superviseur).toEqual({
        idUtilisateur: idSuperviseur,
        entitesSupervisees: [donneesEntite],
      });
    });

    it('peut lire un superviseur avec plusieurs entités chiffrées', async () => {
      const idSuperviseur = unUUIDRandom();
      const entiteA = { nom: 'entiteA', siret: 'siretA', departement: '75' };
      const entiteB = { nom: 'entiteB', siret: 'siretB', departement: '44' };
      await trx.table('superviseurs').insert({
        id_superviseur: idSuperviseur,
        siret_hash: chiffrement.hacheSha256('siretA'),
        donnees: await chiffrement.chiffre(entiteA),
      });
      await trx.table('superviseurs').insert({
        id_superviseur: idSuperviseur,
        siret_hash: chiffrement.hacheSha256('siretB'),
        donnees: await chiffrement.chiffre(entiteB),
      });

      const superviseur = await persistance.lisSuperviseur(idSuperviseur);

      expect(superviseur).toEqual({
        idUtilisateur: idSuperviseur,
        entitesSupervisees: [entiteA, entiteB],
      });
    });
  });

  describe('sur demande de savoir si un utilisateur est superviseur', () => {
    const superviseUneEntite = async (idSuperviseur: string) => {
      await trx.table('superviseurs').insert({
        id_superviseur: idSuperviseur,
        siret_hash: chiffrement.hacheSha256('siret'),
        donnees: await chiffrement.chiffre({ nom: 'nom', siret: 'siret' }),
      });
    };

    it("répond non s'il ne supervise aucune entité", async () => {
      await superviseUneEntite(unUUIDRandom());

      const estSuperviseur = await persistance.estSuperviseur(unUUIDRandom());

      expect(estSuperviseur).toBe(false);
    });

    it("répond oui s'il supervise au moins une entité", async () => {
      const idSuperviseur = unUUIDRandom();
      await superviseUneEntite(idSuperviseur);

      const estSuperviseur = await persistance.estSuperviseur(idSuperviseur);

      expect(estSuperviseur).toBe(true);
    });
  });

  describe("sur demande de suppression d'un superviseur", () => {
    it('supprime toutes les lignes du superviseur', async () => {
      const idSuperviseur = unUUIDRandom();
      const donneesEntite = { siret: 'siret', nom: 'nom', departement: '75' };
      await trx.table('superviseurs').insert({
        id_superviseur: idSuperviseur,
        siret_hash: chiffrement.hacheSha256('siret'),
        donnees: await chiffrement.chiffre(donneesEntite),
      });

      await persistance.supprimeSuperviseur(idSuperviseur);

      const superviseur = await persistance.lisSuperviseur(idSuperviseur);
      expect(superviseur).toBeUndefined();
    });
  });

  describe("sur demande de mise à jour d'un superviseur", () => {
    it("ajoute le nouveau superviseur s'il n'existe pas", async () => {
      const idSuperviseur = unUUIDRandom();
      const donneesEntite = { siret: 'siret', nom: 'nom', departement: '75' };

      await persistance.sauvegardeSuperviseur({
        idUtilisateur: idSuperviseur,
        entitesSupervisees: [donneesEntite],
      });

      const superviseurSauvegarde =
        await persistance.lisSuperviseur(idSuperviseur);
      expect(superviseurSauvegarde).toEqual({
        idUtilisateur: idSuperviseur,
        entitesSupervisees: [donneesEntite],
      });
    });

    it("met à jour les entités du superviseur s'il existe", async () => {
      const idSuperviseur = unUUIDRandom();
      const entiteA = { siret: 'siretA', nom: 'nomA', departement: '75' };
      const entiteB = { siret: 'siretB', nom: 'nomB', departement: '75' };
      const entiteC = { siret: 'siretC', nom: 'nomC', departement: '75' };
      await trx.table('superviseurs').insert({
        id_superviseur: idSuperviseur,
        siret_hash: chiffrement.hacheSha256('siretA'),
        donnees: await chiffrement.chiffre(entiteA),
      });
      await trx.table('superviseurs').insert({
        id_superviseur: idSuperviseur,
        siret_hash: chiffrement.hacheSha256('siretB'),
        donnees: await chiffrement.chiffre(entiteB),
      });

      await persistance.sauvegardeSuperviseur({
        idUtilisateur: idSuperviseur,
        entitesSupervisees: [entiteB, entiteC],
      });

      const superviseur = await persistance.lisSuperviseur(idSuperviseur);
      expect(superviseur).toEqual({
        idUtilisateur: idSuperviseur,
        entitesSupervisees: [entiteB, entiteC],
      });
    });
    it("supprime le superviseur s'il n'a plus d'entité supervisée", async () => {
      const idSuperviseur = unUUIDRandom();
      const entiteA = { siret: 'siretA', nom: 'nomA', departement: '75' };
      await trx.table('superviseurs').insert({
        id_superviseur: idSuperviseur,
        siret_hash: chiffrement.hacheSha256('siretA'),
        donnees: await chiffrement.chiffre(entiteA),
      });

      await persistance.sauvegardeSuperviseur({
        idUtilisateur: idSuperviseur,
        entitesSupervisees: [],
      });

      const superviseur = await persistance.lisSuperviseur(idSuperviseur);
      expect(superviseur).toBeUndefined();
    });
  });

  describe("sur demande de mise à jour d'un admin d'organisations", () => {
    it("ajoute le nouvel admin s'il n'existe pas", async () => {
      const idAdmin = unUUIDRandom();
      const donneesEntite = { siret: 'siret' };

      await persistance.sauvegardeAdminOrganisations({
        idUtilisateur: idAdmin,
        entitesAdministrees: [donneesEntite],
      });

      const adminSauvegarde = await persistance.lisAdminOrganisations(idAdmin);
      expect(adminSauvegarde).toEqual({
        idUtilisateur: idAdmin,
        entitesAdministrees: [donneesEntite],
      });
    });

    it("mets à jour les entités de l'admin s'il existe", async () => {
      const idAdmin = unUUIDRandom();
      const donneesEntiteA = {
        nom: 'nomA',
        siret: 'siretA',
        departement: '75',
      };
      const donneesEntiteB = {
        nom: 'nomB',
        siret: 'siretB',
        departement: '75',
      };
      const donneesEntiteC = {
        nom: 'nomC',
        siret: 'siretC',
        departement: '75',
      };
      await trx.table('admins_organisations').insert({
        id_utilisateur: idAdmin,
        siret_hash: chiffrement.hacheSha256('siretA'),
        donnees: await chiffrement.chiffre(donneesEntiteA),
      });
      await trx.table('admins_organisations').insert({
        id_utilisateur: idAdmin,
        siret_hash: chiffrement.hacheSha256('siretB'),
        donnees: await chiffrement.chiffre(donneesEntiteB),
      });

      await persistance.sauvegardeAdminOrganisations({
        idUtilisateur: idAdmin,
        entitesAdministrees: [donneesEntiteB, donneesEntiteC],
      });

      const admin = await persistance.lisAdminOrganisations(idAdmin);
      expect(admin).toEqual({
        idUtilisateur: idAdmin,
        entitesAdministrees: [donneesEntiteB, donneesEntiteC],
      });
    });

    it("supprime l'admin s'il n'a plus d'entités administrées", async () => {
      const idAdmin = unUUIDRandom();
      const donneesEntite = { siret: 'siret' };
      await persistance.sauvegardeAdminOrganisations({
        idUtilisateur: idAdmin,
        entitesAdministrees: [donneesEntite],
      });

      await persistance.sauvegardeAdminOrganisations({
        idUtilisateur: idAdmin,
        entitesAdministrees: [],
      });

      const adminSauvegarde = await persistance.lisAdminOrganisations(idAdmin);
      expect(adminSauvegarde).toBeUndefined();
    });

    it('ne supprime pas les autres admins', async () => {
      const idAdmin1 = unUUIDRandom();
      const idAdmin2 = unUUIDRandom();
      const donneesEntite1 = { siret: 'siret-1' };
      const donneesEntite2 = { siret: 'siret-2' };
      await persistance.sauvegardeAdminOrganisations({
        idUtilisateur: idAdmin1,
        entitesAdministrees: [donneesEntite1],
      });

      await persistance.sauvegardeAdminOrganisations({
        idUtilisateur: idAdmin2,
        entitesAdministrees: [donneesEntite2],
      });

      const adminSauvegarde = await persistance.lisAdminOrganisations(idAdmin1);
      expect(adminSauvegarde).toBeDefined();
    });
  });

  describe("sur demande de lecture des notifications d'un utilisateur", () => {
    it('retourne uniquement les notifications de cet utilisateur', async () => {
      const idUtilisateur = unUUIDRandom();
      const id = unUUIDRandom();
      const idActeur = unUUIDRandom();
      const date = new Date();
      await trx.table('notifications_transactionnelles').insert({
        id,
        lue: false,
        id_acteur: idActeur,
        id_destinataire: idUtilisateur,
        metadonnees: { proprietes: 42 },
        type: 'mentionDansMesure',
        date,
      });
      await trx.table('notifications_transactionnelles').insert({
        id: unUUIDRandom(),
        lue: false,
        id_acteur: unUUIDRandom(),
        id_destinataire: unUUIDRandom(),
        metadonnees: { proprietes: 42 },
        type: 'mentionDansMesure',
        date: new Date(),
      });

      const notifications = await persistance.lisNotificationsDe(idUtilisateur);

      expect(notifications).toHaveLength(1);
      expect(notifications[0]).toEqual({
        id,
        lue: false,
        idActeur,
        idDestinataire: idUtilisateur,
        metadonnees: { proprietes: 42 },
        type: 'mentionDansMesure',
        date,
        dateExpiration: null,
      });
    });

    it('sait lire une métadonnées au format date (pour dateExpirationHomologation)', async () => {
      const idDestinataire = unUUIDRandom();
      await trx.table('notifications_transactionnelles').insert({
        id: unUUIDRandom(),
        lue: false,
        id_acteur: unUUIDRandom(),
        id_destinataire: idDestinataire,
        metadonnees: { dateExpirationHomologation: new Date() },
        type: 'homologationExpiree',
        date: new Date(),
      });

      const notifications =
        await persistance.lisNotificationsDe(idDestinataire);

      expect(
        (
          notifications[0]
            .metadonnees as MetadonneesNotificationExpirationHomologation
        ).dateExpirationHomologation
      ).toBeInstanceOf(Date);
    });
  });

  describe("sur demande de lecture de la notification d'un utilisateur", () => {
    it('retourne cette notification', async () => {
      const idUtilisateur = unUUIDRandom();
      const id = unUUIDRandom();
      const idActeur = unUUIDRandom();
      const date = new Date();
      await trx.table('notifications_transactionnelles').insert({
        id,
        lue: false,
        id_acteur: idActeur,
        id_destinataire: idUtilisateur,
        metadonnees: { proprietes: 42 },
        type: 'mentionDansMesure',
        date,
      });

      const notification = await persistance.lisNotificationDe(
        id,
        idUtilisateur
      );

      expect(notification).toEqual({
        id,
        lue: false,
        idActeur,
        idDestinataire: idUtilisateur,
        metadonnees: { proprietes: 42 },
        type: 'mentionDansMesure',
        date,
        dateExpiration: null,
      });
    });

    it('sait lire une métadonnées au format date (pour dateExpirationHomologation)', async () => {
      const idDestinataire = unUUIDRandom();
      const id = unUUIDRandom();
      await trx.table('notifications_transactionnelles').insert({
        id,
        lue: false,
        id_acteur: unUUIDRandom(),
        id_destinataire: idDestinataire,
        metadonnees: { dateExpirationHomologation: new Date() },
        type: 'homologationExpiree',
        date: new Date(),
      });

      const notification = await persistance.lisNotificationDe(
        id,
        idDestinataire
      );

      expect(
        (
          notification!
            .metadonnees as MetadonneesNotificationExpirationHomologation
        ).dateExpirationHomologation
      ).toBeInstanceOf(Date);
    });
  });

  describe("sur demande de sauvegarde d'une notification", () => {
    it('persiste la notification', async () => {
      const idUtilisateur = unUUIDRandom();
      const donnees: DonneesNotificationTransactionnelle = {
        id: unUUIDRandom(),
        lue: true,
        idActeur: unUUIDRandom(),
        idDestinataire: idUtilisateur,
        metadonnees: {
          idMesure: 'analyseProtectionDonnees',
          idService: unUUIDRandom(),
          typeMesure: 'generale',
        },
        type: 'mentionDansMesure',
        date: new Date(),
        dateExpiration: new Date('2021-08-01T00:00:00.000Z'),
      };

      await persistance.sauvegardeNotificationTransactionnelle(donnees);

      const notifications = await persistance.lisNotificationsDe(idUtilisateur);
      expect(notifications).toHaveLength(1);
      expect(notifications[0]).toEqual(donnees);
    });

    it('met à jour une notification existante', async () => {
      const idUtilisateur = unUUIDRandom();
      const idNotification = unUUIDRandom();
      const donnees: DonneesNotificationTransactionnelle = {
        id: idNotification,
        lue: false,
        idActeur: unUUIDRandom(),
        idDestinataire: idUtilisateur,
        metadonnees: {
          idMesure: 'analyseProtectionDonnees',
          idService: unUUIDRandom(),
          typeMesure: 'generale',
        },
        type: 'mentionDansMesure',
        date: new Date(),
      };
      await persistance.sauvegardeNotificationTransactionnelle(donnees);

      await persistance.sauvegardeNotificationTransactionnelle({
        ...donnees,
        lue: true,
      });

      const notifications = await persistance.lisNotificationsDe(idUtilisateur);
      expect(notifications).toHaveLength(1);
      expect(notifications[0].lue).toBeTruthy();
    });
  });

  describe("sur demande de suppression d'une notification", () => {
    it('la supprime', async () => {
      const id = unUUIDRandom();
      const idDestinataire = unUUIDRandom();
      await trx.table('notifications_transactionnelles').insert({
        id,
        lue: false,
        id_acteur: unUUIDRandom(),
        id_destinataire: idDestinataire,
        metadonnees: { proprietes: 42 },
        type: 'mentionDansMesure',
        date: new Date(),
      });

      await persistance.supprimeNotificationTransactionnelle(id);

      const notifications =
        await persistance.lisNotificationsDe(idDestinataire);
      expect(notifications).toHaveLength(0);
    });
  });

  describe('sur demande de lecture du rapport de notifications', () => {
    it('ne considère que les notifications datant des 7 derniers jours', async () => {
      const idDestinataire = unUUIDRandom();
      const date = new Date();
      const ilYA30Jours = new Date();
      ilYA30Jours.setDate(ilYA30Jours.getDate() - 30);

      await insereUneNotification({
        idDestinataire,
        date,
      });
      await insereUneNotification({
        idDestinataire,
        date: ilYA30Jours,
      });

      const notifications = await persistance.lisRapportNotifications();

      expect(notifications.get(idDestinataire)?.mentionDansMesure).toBe(1);
    });

    it('ne considère pas les notifications du futur', async () => {
      const idDestinataire = unUUIDRandom();
      const date = new Date();
      const dans30Jours = new Date();
      dans30Jours.setDate(dans30Jours.getDate() + 30);

      await insereUneNotification({
        idDestinataire,
        date,
      });
      await insereUneNotification({
        idDestinataire,
        date: dans30Jours,
      });

      const notifications = await persistance.lisRapportNotifications();

      expect(notifications.get(idDestinataire)?.mentionDansMesure).toBe(1);
    });

    it('ne considère pas les notifications expirées', async () => {
      const idDestinataire = unUUIDRandom();
      const ilYA1Jour = new Date();
      ilYA1Jour.setDate(ilYA1Jour.getDate() - 1);

      await insereUneNotification({
        idDestinataire,
        dateExpiration: ilYA1Jour,
      });

      const notifications = await persistance.lisRapportNotifications();

      expect(notifications.get(idDestinataire)).toBe(undefined);
    });

    it('ne considère que les notifications non lue', async () => {
      const idDestinataire = unUUIDRandom();
      await insereUneNotification({
        idDestinataire,
        lue: false,
      });
      await insereUneNotification({
        idDestinataire,
        lue: true,
      });

      const notifications = await persistance.lisRapportNotifications();

      expect(notifications.get(idDestinataire)).toEqual({
        mentionDansMesure: 1,
      });
    });

    it('groupe par destinataire, et compte par type de notification', async () => {
      const idDestinataire1 = unUUIDRandom();
      const idDestinataire2 = unUUIDRandom();

      await insereUneNotification({
        idDestinataire: idDestinataire1,
        // @ts-expect-error On force un type inexistant pour les compter
        type: 'TYPE_A',
      });
      await insereUneNotification({
        idDestinataire: idDestinataire1,
        // @ts-expect-error On force un type inexistant pour les compter
        type: 'TYPE_A',
      });
      await insereUneNotification({
        idDestinataire: idDestinataire1,
        // @ts-expect-error On force un type inexistant pour les compter
        type: 'TYPE_B',
      });
      await insereUneNotification({
        idDestinataire: idDestinataire2,
        // @ts-expect-error On force un type inexistant pour les compter
        type: 'TYPE_A',
      });

      const notifications = await persistance.lisRapportNotifications();

      expect(notifications.get(idDestinataire1)).toEqual({
        TYPE_A: 2,
        TYPE_B: 1,
      });
      expect(notifications.get(idDestinataire2)).toEqual({
        TYPE_A: 1,
      });
    });
  });

  describe("sur demande de suppression des notifications d'un service", () => {
    it('ne supprime que les notifications le concernant', async () => {
      const idServiceASupprimer = unUUIDRandom();
      const idServiceAConserver = unUUIDRandom();
      await insereUneNotification({
        metadonnees: {
          idService: idServiceASupprimer,
          idMesure: 'analyseProtectionDonnees',
          typeMesure: 'generale',
        },
      });
      await insereUneNotification({
        metadonnees: {
          idService: idServiceAConserver,
          idMesure: 'analyseProtectionDonnees',
          typeMesure: 'generale',
        },
      });

      await persistance.supprimeNotificationsTransactionnellesDuService(
        idServiceASupprimer
      );

      const notifications = await trx
        .table('notifications_transactionnelles')
        .select();
      expect(notifications).toHaveLength(1);
      expect(notifications[0].metadonnees.idService).toBe(idServiceAConserver);
    });
  });

  describe("sur demande de suppression des notifications de mesures générales d'un service", () => {
    it('ne supprime que les notifications de mesures générales du service', async () => {
      const idService = unUUIDRandom();
      const idAutreService = unUUIDRandom();
      await insereUneNotification({
        metadonnees: {
          idService,
          idMesure: 'analyseProtectionDonnees',
          typeMesure: 'generale',
        },
      });
      await insereUneNotification({
        metadonnees: {
          idService,
          idMesure: unUUIDRandom(),
          typeMesure: 'specifique',
        },
      });
      await insereUneNotification({
        type: 'invitationService',
        metadonnees: { idService },
      });
      await insereUneNotification({
        metadonnees: {
          idService: idAutreService,
          idMesure: 'analyseProtectionDonnees',
          typeMesure: 'generale',
        },
      });

      await persistance.supprimeNotificationsMesuresGeneralesDuService(
        idService
      );

      const restantes = await trx
        .table('notifications_transactionnelles')
        .select();
      expect(restantes).toHaveLength(3);
      expect(
        restantes.filter(
          (n) =>
            n.metadonnees.idService === idService &&
            n.metadonnees.typeMesure === 'generale'
        )
      ).toHaveLength(0);
    });
  });

  describe("sur demande de sauvegarde d'une clé d'API", () => {
    it('insère une nouvelle clé', async () => {
      const cle = uneCleApi();

      await persistance.sauvegardeCleApi(cle);

      const lignes = await trx.table('cles_api').select();
      expect(lignes).toHaveLength(1);
      expect(lignes[0]).toMatchObject({
        id: cle.id,
        id_utilisateur: cle.idUtilisateur,
        prefixe: cle.prefixe,
        empreinte: cle.empreinte,
        date_expiration: cle.dateExpiration,
        date_revocation: null,
      });
    });

    it('met à jour une clé existante, pour persister sa révocation', async () => {
      const cle = uneCleApi();
      await persistance.sauvegardeCleApi(cle);

      await persistance.sauvegardeCleApi({
        ...cle,
        dateRevocation: new Date('2026-09-21T10:00:00Z'),
      });

      const lignes = await trx.table('cles_api').select();
      expect(lignes).toHaveLength(1);
      expect(lignes[0].date_revocation).toEqual(
        new Date('2026-09-21T10:00:00Z')
      );
    });
  });

  describe("sur demande de lecture des clés d'API d'un utilisateur", () => {
    it("retourne uniquement les clés de l'utilisateur", async () => {
      const idUtilisateur = unUUIDRandom();
      const saCle = uneCleApi({ idUtilisateur });
      await persistance.sauvegardeCleApi(saCle);
      await persistance.sauvegardeCleApi(uneCleApi());

      const cles = await persistance.lisClesApiDe(idUtilisateur);

      expect(cles).toEqual([saCle]);
    });

    it('retourne la date de révocation quand la clé est révoquée', async () => {
      const cleRevoquee = uneCleApi({
        dateRevocation: new Date('2026-09-21T10:00:00Z'),
      });
      await persistance.sauvegardeCleApi(cleRevoquee);

      const [cle] = await persistance.lisClesApiDe(cleRevoquee.idUtilisateur);

      expect(cle.dateRevocation).toEqual(new Date('2026-09-21T10:00:00Z'));
    });
  });

  describe("sur demande de lecture d'une clé d'API par son empreinte", () => {
    it('retourne la clé correspondante', async () => {
      const cle = uneCleApi({ empreinte: 'empreinte-recherchee' });
      await persistance.sauvegardeCleApi(cle);
      await persistance.sauvegardeCleApi(uneCleApi());

      const cleLue = await persistance.lisCleApiParEmpreinte(
        'empreinte-recherchee'
      );

      expect(cleLue).toEqual(cle);
    });

    it('retourne `undefined` si aucune clé ne correspond', async () => {
      const cleLue = await persistance.lisCleApiParEmpreinte('inconnue');

      expect(cleLue).toBeUndefined();
    });
  });

  describe("sur demande de sauvegarde d'un groupe de services", () => {
    it('chiffre le libellé', async () => {
      const groupe = unGroupeServices({ libelle: 'Santé RH' });

      await persistance.sauvegardeGroupeServices(groupe);

      const lignes = await trx.table('groupes_services').select();
      expect(lignes).toEqual([
        {
          id: groupe.id,
          id_utilisateur: groupe.idUtilisateur,
          donnees: { coffreFort: { libelle: 'Santé RH' }, chiffre: true },
        },
      ]);
    });

    it("met à jour le libellé d'un groupe existant", async () => {
      const groupe = unGroupeServices({ libelle: 'Métier' });
      await persistance.sauvegardeGroupeServices(groupe);

      await persistance.sauvegardeGroupeServices({
        ...groupe,
        libelle: 'Support',
      });

      const lignes = await trx.table('groupes_services').select();
      expect(lignes).toHaveLength(1);
      expect(lignes[0].donnees.coffreFort).toEqual({ libelle: 'Support' });
    });
  });

  describe("sur demande de lecture des groupes de services d'un utilisateur", () => {
    it('retourne uniquement les groupes lui appartenant, déchiffrés', async () => {
      const idUtilisateur = unUUIDRandom();
      const sonGroupe = unGroupeServices({ idUtilisateur });
      await persistance.sauvegardeGroupeServices(sonGroupe);
      await persistance.sauvegardeGroupeServices(unGroupeServices());

      const groupes = await persistance.lisGroupesServicesDe(idUtilisateur);

      expect(groupes).toEqual([sonGroupe]);
    });

    it('retourne pour chaque groupe les ids de services associés', async () => {
      const idUtilisateur = unUUIDRandom();
      const groupe1 = unGroupeServices({ idUtilisateur, libelle: '1' });
      const groupe2 = unGroupeServices({ idUtilisateur, libelle: '2' });
      await persistance.sauvegardeGroupeServices(groupe1);
      await persistance.sauvegardeGroupeServices(groupe2);
      const idService1 = unUUIDRandom();
      const idService2 = unUUIDRandom();
      await persistance.associeServicesAuGroupe(groupe1.id, [
        idService1,
        idService2,
      ]);
      await persistance.associeServicesAuGroupe(groupe2.id, [idService1]);

      const groupes = await persistance.lisGroupesServicesDe(idUtilisateur);

      const idsServicesDuGroupe1 = groupes.find(
        (g) => g.id === groupe1.id
      )!.idServicesAssocies;
      expect(idsServicesDuGroupe1).toHaveLength(2);
      expect(idsServicesDuGroupe1).toEqual(
        expect.arrayContaining([idService1, idService2])
      );
      expect(
        groupes.find((g) => g.id === groupe2.id)!.idServicesAssocies
      ).toEqual([idService1]);
    });
  });

  describe("sur demande d'association d'un groupe à des services", () => {
    it('associe les services', async () => {
      const groupeServices = unGroupeServices();
      await persistance.sauvegardeGroupeServices(groupeServices);
      const idService1 = unUUIDRandom();
      const idService2 = unUUIDRandom();

      await persistance.associeServicesAuGroupe(groupeServices.id, [
        idService1,
        idService2,
      ]);

      const lignes = await trx
        .table('groupes_services_association_aux_services')
        .select();
      expect(lignes).toEqual([
        { id_groupe: groupeServices.id, id_service: idService1 },
        { id_groupe: groupeServices.id, id_service: idService2 },
      ]);
    });

    it('ne crée pas de doublon si le service est déjà associé', async () => {
      const groupeServices = unGroupeServices();
      await persistance.sauvegardeGroupeServices(groupeServices);
      const idService1 = unUUIDRandom();
      const idService2 = unUUIDRandom();
      await persistance.associeServicesAuGroupe(groupeServices.id, [
        idService1,
      ]);

      await persistance.associeServicesAuGroupe(groupeServices.id, [
        idService1,
        idService2,
      ]);

      const lignes = await trx
        .table('groupes_services_association_aux_services')
        .select();
      expect(lignes).toEqual([
        { id_groupe: groupeServices.id, id_service: idService1 },
        { id_groupe: groupeServices.id, id_service: idService2 },
      ]);
    });
  });

  describe("sur demande de dissociation de services d'un groupe", () => {
    it('dissocie les services', async () => {
      const groupeServices = unGroupeServices();
      await persistance.sauvegardeGroupeServices(groupeServices);
      const idService1 = unUUIDRandom();
      const idService2 = unUUIDRandom();
      await persistance.associeServicesAuGroupe(groupeServices.id, [
        idService1,
        idService2,
      ]);

      await persistance.supprimeAssociationServicesAuGroupe(groupeServices.id, [
        idService1,
        idService2,
      ]);

      const lignes = await trx
        .table('groupes_services_association_aux_services')
        .select();
      expect(lignes).toEqual([]);
    });

    it('ignore un service qui ne serait pas associé', async () => {
      const groupeServices = unGroupeServices();
      await persistance.sauvegardeGroupeServices(groupeServices);
      const idService1 = unUUIDRandom();
      const idService2 = unUUIDRandom();
      await persistance.associeServicesAuGroupe(groupeServices.id, [
        idService1,
      ]);

      await persistance.supprimeAssociationServicesAuGroupe(groupeServices.id, [
        idService1,
        idService2,
      ]);

      const lignes = await trx
        .table('groupes_services_association_aux_services')
        .select();
      expect(lignes).toEqual([]);
    });
  });

  describe("sur demande de suppression d'un groupe de services", () => {
    it('supprime uniquement le groupe concerné', async () => {
      const aSupprimer = unGroupeServices();
      const aConserver = unGroupeServices();
      await persistance.sauvegardeGroupeServices(aSupprimer);
      await persistance.sauvegardeGroupeServices(aConserver);

      await persistance.supprimeGroupeServices(aSupprimer.id);

      const lignes = await trx.table('groupes_services').select('id');
      expect(lignes).toEqual([{ id: aConserver.id }]);
    });

    it('supprime également les associations avec les services', async () => {
      const aSupprimer = unGroupeServices();
      await persistance.sauvegardeGroupeServices(aSupprimer);
      const idService1 = unUUIDRandom();
      const idService2 = unUUIDRandom();
      await persistance.associeServicesAuGroupe(aSupprimer.id, [
        idService1,
        idService2,
      ]);

      await persistance.supprimeGroupeServices(aSupprimer.id);

      const lignes = await trx
        .table('groupes_services_association_aux_services')
        .select();
      expect(lignes).toEqual([]);
    });
  });

  describe("sur demande de sauvegarde d'un groupe d'entités", () => {
    it('chiffre le libellé', async () => {
      const groupe = unGroupeEntites({ libelle: 'Région Nord' });

      await persistance.sauvegardeGroupeEntites(groupe);

      const lignes = await trx.table('groupes_entites').select();
      expect(lignes).toEqual([
        {
          id: groupe.id,
          id_utilisateur: groupe.idUtilisateur,
          donnees: { coffreFort: { libelle: 'Région Nord' }, chiffre: true },
        },
      ]);
    });

    it("met à jour le libellé d'un groupe existant", async () => {
      const groupe = unGroupeEntites({ libelle: 'Région Nord' });
      await persistance.sauvegardeGroupeEntites(groupe);

      await persistance.sauvegardeGroupeEntites({
        ...groupe,
        libelle: 'Région Sud',
      });

      const lignes = await trx.table('groupes_entites').select();
      expect(lignes).toHaveLength(1);
      expect(lignes[0].donnees.coffreFort).toEqual({ libelle: 'Région Sud' });
    });
  });

  describe("sur demande de lecture des groupes d'entités d'un utilisateur", () => {
    it('retourne uniquement les groupes lui appartenant, déchiffrés', async () => {
      const idUtilisateur = unUUIDRandom();
      const sonGroupe = unGroupeEntites({ idUtilisateur });
      await persistance.sauvegardeGroupeEntites(sonGroupe);
      await persistance.sauvegardeGroupeEntites(unGroupeEntites());

      const groupes = await persistance.lisGroupesEntitesDe(idUtilisateur, []);

      expect(groupes).toEqual([sonGroupe]);
    });

    it('retourne pour chaque groupe les SIRETs associés', async () => {
      const idUtilisateur = unUUIDRandom();
      const groupe1 = unGroupeEntites({ idUtilisateur, libelle: '1' });
      const groupe2 = unGroupeEntites({ idUtilisateur, libelle: '2' });
      await persistance.sauvegardeGroupeEntites(groupe1);
      await persistance.sauvegardeGroupeEntites(groupe2);
      await persistance.associeEntitesAuGroupe(groupe1.id, [
        '11111111100011',
        '22222222200022',
      ]);
      await persistance.associeEntitesAuGroupe(groupe2.id, ['11111111100011']);

      const groupes = await persistance.lisGroupesEntitesDe(idUtilisateur, [
        '11111111100011',
        '22222222200022',
      ]);

      const siretsDuGroupe1 = groupes.find(
        (g) => g.id === groupe1.id
      )!.siretsAssocies;
      expect(siretsDuGroupe1).toHaveLength(2);
      expect(siretsDuGroupe1).toEqual(
        expect.arrayContaining(['11111111100011', '22222222200022'])
      );
      expect(groupes.find((g) => g.id === groupe2.id)!.siretsAssocies).toEqual([
        '11111111100011',
      ]);
    });

    it('ne retourne pas les SIRETs associés qui ne sont plus dans le périmètre', async () => {
      const idUtilisateur = unUUIDRandom();
      const groupe = unGroupeEntites({ idUtilisateur });
      await persistance.sauvegardeGroupeEntites(groupe);
      await persistance.associeEntitesAuGroupe(groupe.id, [
        '11111111100011',
        '22222222200022',
      ]);

      const groupes = await persistance.lisGroupesEntitesDe(idUtilisateur, [
        '11111111100011',
      ]);

      expect(groupes[0].siretsAssocies).toEqual(['11111111100011']);
    });
  });

  describe("sur demande d'association d'un groupe à des entités", () => {
    it('associe les entités par le hash de leur SIRET', async () => {
      const groupe = unGroupeEntites();
      await persistance.sauvegardeGroupeEntites(groupe);

      await persistance.associeEntitesAuGroupe(groupe.id, [
        '11111111100011',
        '22222222200022',
      ]);

      const lignes = await trx
        .table('groupes_entites_association_aux_entites')
        .select();
      expect(lignes).toEqual([
        { id_groupe: groupe.id, siret_hash: '11111111100011-haché256' },
        { id_groupe: groupe.id, siret_hash: '22222222200022-haché256' },
      ]);
    });

    it("ne crée pas de doublon si l'entité est déjà associée", async () => {
      const groupe = unGroupeEntites();
      await persistance.sauvegardeGroupeEntites(groupe);
      await persistance.associeEntitesAuGroupe(groupe.id, ['11111111100011']);

      await persistance.associeEntitesAuGroupe(groupe.id, [
        '11111111100011',
        '22222222200022',
      ]);

      const lignes = await trx
        .table('groupes_entites_association_aux_entites')
        .select();
      expect(lignes).toEqual([
        { id_groupe: groupe.id, siret_hash: '11111111100011-haché256' },
        { id_groupe: groupe.id, siret_hash: '22222222200022-haché256' },
      ]);
    });
  });

  describe("sur demande de dissociation d'entités d'un groupe", () => {
    it('dissocie les entités', async () => {
      const groupe = unGroupeEntites();
      await persistance.sauvegardeGroupeEntites(groupe);
      await persistance.associeEntitesAuGroupe(groupe.id, [
        '11111111100011',
        '22222222200022',
      ]);

      await persistance.supprimeAssociationEntitesAuGroupe(groupe.id, [
        '11111111100011',
        '22222222200022',
      ]);

      const lignes = await trx
        .table('groupes_entites_association_aux_entites')
        .select();
      expect(lignes).toEqual([]);
    });
  });

  describe("sur demande de suppression d'un groupe d'entités", () => {
    it('supprime uniquement le groupe concerné', async () => {
      const aSupprimer = unGroupeEntites();
      const aConserver = unGroupeEntites();
      await persistance.sauvegardeGroupeEntites(aSupprimer);
      await persistance.sauvegardeGroupeEntites(aConserver);

      await persistance.supprimeGroupeEntites(aSupprimer.id);

      const lignes = await trx.table('groupes_entites').select('id');
      expect(lignes).toEqual([{ id: aConserver.id }]);
    });

    it('supprime également les associations avec les entités', async () => {
      const aSupprimer = unGroupeEntites();
      await persistance.sauvegardeGroupeEntites(aSupprimer);
      await persistance.associeEntitesAuGroupe(aSupprimer.id, [
        '11111111100011',
        '22222222200022',
      ]);

      await persistance.supprimeGroupeEntites(aSupprimer.id);

      const lignes = await trx
        .table('groupes_entites_association_aux_entites')
        .select();
      expect(lignes).toEqual([]);
    });
  });

  const insereUnService = async (idService: UUID) => {
    await trx
      .table('services')
      .insert({ id: idService, donnees: {}, nom_service_hash: idService });
  };

  describe('concernant les tags des mesures', () => {
    beforeEach(async () => {
      await insereUnService(unUUID('1'));
      await insereUnService(unUUID('2'));
      await insereUnService(unUUID('3'));
    });

    it('supprime les tags des mesures quand le service est supprimé', async () => {
      await persistance.sauvegardeTagsMesures(unUUID('1'), [
        { idMesure: 'RECENSEMENT.1', tags: ['Pentest'] },
      ]);

      await trx
        .table('services')
        .where({ id: unUUID('1') })
        .delete();

      const lignes = await trx.table('tags_mesures').select();
      expect(lignes).toEqual([]);
    });

    describe("sur demande de sauvegarde des tags d'une mesure", () => {
      const desTagsMesure = (
        donnees: Partial<DonneesTagsMesure> = {}
      ): DonneesTagsMesure => ({
        idMesure: 'RECENSEMENT.1',
        tags: ['Pentest', 'API'],
        ...donnees,
      });

      it('persiste les tags en clair', async () => {
        await persistance.sauvegardeTagsMesures(unUUID('1'), [desTagsMesure()]);

        const lignes = await trx.table('tags_mesures').select();
        expect(lignes).toEqual([
          {
            id_service: unUUID('1'),
            id_mesure: 'RECENSEMENT.1',
            tags: ['Pentest', 'API'],
          },
        ]);
      });

      it("remplace les tags d'une mesure déjà taguée", async () => {
        await persistance.sauvegardeTagsMesures(unUUID('1'), [desTagsMesure()]);

        await persistance.sauvegardeTagsMesures(unUUID('1'), [
          desTagsMesure({ tags: ['Backend'] }),
        ]);

        const lignes = await trx.table('tags_mesures').select();
        expect(lignes).toHaveLength(1);
        expect(lignes[0].tags).toEqual(['Backend']);
      });

      it('peut supprimer tous les tags', async () => {
        await persistance.sauvegardeTagsMesures(unUUID('1'), [desTagsMesure()]);

        await persistance.sauvegardeTagsMesures(unUUID('1'), [
          desTagsMesure({ tags: [] }),
        ]);

        const lignes = await trx.table('tags_mesures').select();
        expect(lignes).toHaveLength(1);
        expect(lignes[0].tags).toHaveLength(0);
      });

      it('persiste les tags de plusieurs mesures en une fois', async () => {
        await persistance.sauvegardeTagsMesures(unUUID('1'), [
          desTagsMesure({ idMesure: 'RECENSEMENT.1', tags: ['Pentest'] }),
          desTagsMesure({ idMesure: 'RECENSEMENT.2', tags: ['API'] }),
        ]);

        const lignes = await trx
          .table('tags_mesures')
          .select()
          .orderBy('id_mesure');
        expect(lignes).toEqual([
          {
            id_service: unUUID('1'),
            id_mesure: 'RECENSEMENT.1',
            tags: ['Pentest'],
          },
          {
            id_service: unUUID('1'),
            id_mesure: 'RECENSEMENT.2',
            tags: ['API'],
          },
        ]);
      });

      it("ne fait rien s'il n'y a aucune mesure à sauvegarder", async () => {
        await persistance.sauvegardeTagsMesures(unUUID('1'), []);

        const lignes = await trx.table('tags_mesures').select();
        expect(lignes).toEqual([]);
      });
    });

    describe('sur demande de lecture des tags des mesures de plusieurs services', () => {
      it('retourne uniquement les tags des mesures de ces services', async () => {
        const tagsDuService1: DonneesTagsMesure = {
          idMesure: 'RECENSEMENT.1',
          tags: ['Pentest'],
        };
        const tagsDuService2: DonneesTagsMesure = {
          idMesure: 'RECENSEMENT.2',
          tags: ['API'],
        };
        await persistance.sauvegardeTagsMesures(unUUID('1'), [tagsDuService1]);
        await persistance.sauvegardeTagsMesures(unUUID('2'), [tagsDuService2]);
        await persistance.sauvegardeTagsMesures(unUUID('3'), [
          { idMesure: 'RECENSEMENT.1', tags: ['Autre'] },
        ]);

        const tags = await persistance.lisTagsMesuresDesServices([
          unUUID('1'),
          unUUID('2'),
        ]);

        expect(tags).toHaveLength(2);
        expect(tags).toEqual(
          expect.arrayContaining([tagsDuService1, tagsDuService2])
        );
      });

      it("retourne une liste vide si aucune mesure des services n'est taguée", async () => {
        const tags = await persistance.lisTagsMesuresDesServices([unUUID('1')]);

        expect(tags).toEqual([]);
      });

      it("retourne une liste vide si aucun service n'est demandé", async () => {
        const tags = await persistance.lisTagsMesuresDesServices([]);

        expect(tags).toEqual([]);
      });
    });
  });
});
