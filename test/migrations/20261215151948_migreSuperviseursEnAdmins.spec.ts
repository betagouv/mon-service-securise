import Knex from 'knex';
import ClientPgLite from 'knex-pglite';
import 'tsx/esm'; // Pour que `knex.migrate.latest()` s'exécute dans un écosytème où il comprend typescript. Car dans les tests, `tsc` ne s'exécute jamais.
import { up } from '../../migrations/20261215151948_migreSuperviseursEnAdmins.js';
import { down as recreeTableSuperviseurs } from '../../migrations/20261215170749_supprimeTableSuperviseurs.js';
import { unUUID } from '../constructeurs/UUID.ts';

describe('La migration des superviseurs en admins', () => {
  let knex: Knex.Knex;
  let trx: Knex.Knex.Transaction;

  const idAdmin = unUUID('a');
  const idSuperviseur = unUUID('b');

  const ajouteAdmin = async (idUtilisateur: string, siretHash: string) =>
    trx('admins_organisations').insert({
      id_utilisateur: idUtilisateur,
      siret_hash: siretHash,
      donnees: { origine: 'admin' },
    });

  const ajouteSuperviseur = async (idUtilisateur: string, siretHash: string) =>
    trx('superviseurs').insert({
      id_superviseur: idUtilisateur,
      siret_hash: siretHash,
      donnees: { origine: 'superviseur' },
    });

  const perimetresAdmin = async () =>
    trx('admins_organisations')
      .select({
        idUtilisateur: 'id_utilisateur',
        siretHash: 'siret_hash',
        donnees: 'donnees',
      })
      .orderBy(['id_utilisateur', 'siret_hash']);

  beforeAll(async () => {
    knex = Knex({ client: ClientPgLite, dialect: 'postgres', connection: {} });
    await knex.migrate.latest();
    await knex.schema.dropTable('superviseurs_migres_en_admin');
    await recreeTableSuperviseurs(knex);
  });

  beforeEach(async () => {
    trx = await knex.transaction();
  });

  afterEach(async () => {
    await trx.rollback();
  });

  afterAll(async () => {
    await knex.destroy();
  });

  it("rend un superviseur admin de l'entité qu'il supervisait", async () => {
    await ajouteSuperviseur(idSuperviseur, 'siret-1');

    await up(trx);

    expect(await perimetresAdmin()).toEqual([
      {
        idUtilisateur: idSuperviseur,
        siretHash: 'siret-1',
        donnees: { origine: 'superviseur' },
      },
    ]);
  });

  it("ne duplique pas le périmètre d'un utilisateur déjà admin de l'entité qu'il supervisait", async () => {
    await ajouteAdmin(idAdmin, 'siret-1');
    await ajouteSuperviseur(idAdmin, 'siret-1');

    await up(trx);

    expect(await perimetresAdmin()).toEqual([
      {
        idUtilisateur: idAdmin,
        siretHash: 'siret-1',
        donnees: { origine: 'admin' },
      },
    ]);
  });

  it("ajoute l'entité supervisée au périmètre d'un utilisateur admin d'une autre entité", async () => {
    await ajouteAdmin(idAdmin, 'siret-1');
    await ajouteSuperviseur(idAdmin, 'siret-2');

    await up(trx);

    expect(await perimetresAdmin()).toEqual([
      {
        idUtilisateur: idAdmin,
        siretHash: 'siret-1',
        donnees: { origine: 'admin' },
      },
      {
        idUtilisateur: idAdmin,
        siretHash: 'siret-2',
        donnees: { origine: 'superviseur' },
      },
    ]);
  });

  it('supprime tous les superviseurs', async () => {
    await ajouteSuperviseur(idSuperviseur, 'siret-1');
    await ajouteSuperviseur(idAdmin, 'siret-2');

    await up(trx);

    expect(await trx('superviseurs').count({ total: '*' })).toEqual([
      { total: 0 },
    ]);
  });

  it('garde la trace des seules entités nouvellement administrées', async () => {
    await ajouteAdmin(idAdmin, 'siret-1');
    await ajouteSuperviseur(idAdmin, 'siret-1');
    await ajouteSuperviseur(idAdmin, 'siret-2');
    await ajouteSuperviseur(idSuperviseur, 'siret-1');

    await up(trx);

    const traces = await trx('superviseurs_migres_en_admin')
      .select({
        idUtilisateur: 'id_utilisateur',
        siretHash: 'siret_hash',
        donnees: 'donnees',
      })
      .orderBy(['id_utilisateur', 'siret_hash']);
    expect(traces).toEqual([
      {
        idUtilisateur: idAdmin,
        siretHash: 'siret-2',
        donnees: { origine: 'superviseur' },
      },
      {
        idUtilisateur: idSuperviseur,
        siretHash: 'siret-1',
        donnees: { origine: 'superviseur' },
      },
    ]);
  });

  describe('concernant les autorisations', () => {
    const idService = unUUID('c');

    const ajouteAutorisation = async (id: string, donnees: object) =>
      trx('autorisations').insert({
        id,
        donnees: JSON.stringify({
          idUtilisateur: idSuperviseur,
          idService,
          ...donnees,
        }),
      });

    const donneesAutorisation = async (id: string) =>
      (await trx('autorisations').where({ id }).first()).donnees;

    it("transforme une autorisation de superviseur en autorisation d'admin, en conservant ses droits d'avant périmètre", async () => {
      const idAutorisation = unUUID('1');
      const droitsAvantPerimetre = {
        estProprietaire: false,
        droits: { DECRIRE: 1 },
      };
      await ajouteAutorisation(idAutorisation, {
        estProprietaire: true,
        estAdmin: false,
        estSuperviseur: true,
        droitsAvantPerimetre,
      });

      await up(trx);

      expect(await donneesAutorisation(idAutorisation)).toEqual({
        idUtilisateur: idSuperviseur,
        idService,
        estProprietaire: true,
        estAdmin: true,
        droitsAvantPerimetre,
      });
    });

    it('ne modifie pas une autorisation qui ne vient pas de la supervision', async () => {
      const idAutorisation = unUUID('2');
      await ajouteAutorisation(idAutorisation, {
        estProprietaire: false,
        estAdmin: false,
        estSuperviseur: false,
      });

      await up(trx);

      expect(await donneesAutorisation(idAutorisation)).toEqual({
        idUtilisateur: idSuperviseur,
        idService,
        estProprietaire: false,
        estAdmin: false,
        estSuperviseur: false,
      });
    });
  });
});
