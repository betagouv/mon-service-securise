import Knex from 'knex';
import ClientPgLite from 'knex-pglite';
import 'tsx/esm'; // Pour que `knex.migrate.latest()` s'exécute dans un écosytème où il comprend typescript. Car dans les tests, `tsc` ne s'exécute jamais.
import { AdaptateurStatistiquesPostgres } from '../../src/adaptateurs/adaptateurStatistiquesPostgres.ts';
import { AdaptateurStatistiques } from '../../src/adaptateurs/adaptateurStatistiques.interface.ts';
import { unUUIDRandom } from '../constructeurs/UUID.ts';
import { IdStatutMesure } from '../../src/referentiel.types.ts';

describe("L'adaptateur de statistiques publiques Postgres", () => {
  let knex: Knex.Knex;
  let trx: Knex.Knex.Transaction;
  let knexJournal: Knex.Knex;
  let trxJournal: Knex.Knex.Transaction;
  let adaptateur: AdaptateurStatistiques;

  beforeAll(async () => {
    knex = Knex({ client: ClientPgLite, dialect: 'postgres', connection: {} });
    await knex.migrate.latest();

    knexJournal = Knex({
      client: ClientPgLite,
      dialect: 'postgres',
      connection: {},
    });
    await knexJournal.schema.createSchema('journal_mss');
    await knexJournal.schema
      .withSchema('journal_mss')
      .createTable('evenements', (table) => {
        table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
        table.timestamp('date');
        table.text('type');
        table.jsonb('donnees');
      });
  });

  beforeEach(async () => {
    trx = await knex.transaction();
    trxJournal = await knexJournal.transaction();
    adaptateur = new AdaptateurStatistiquesPostgres({
      knex: trx,
      knexJournal: trxJournal,
    });
  });

  afterEach(async () => {
    await trx.rollback();
    await trxJournal.rollback();
  });

  afterAll(async () => {
    await knex.destroy();
    await knexJournal.destroy();
  });

  const inscrisUnUtilisateur = async (avecAcceptationCGU = true) => {
    const idUtilisateur = unUUIDRandom();

    await trxJournal('journal_mss.evenements').insert({
      date: new Date(),
      type: 'NOUVEL_UTILISATEUR_INSCRIT',
      donnees: { idUtilisateur },
    });
    if (avecAcceptationCGU)
      await trxJournal('journal_mss.evenements').insert({
        date: new Date(),
        type: 'CGU_ACCEPTEES',
        donnees: { idUtilisateur },
      });
  };

  const ajouteUnService = async () =>
    trx('services').insert({
      id: unUUIDRandom(),
      nom_service_hash: `nom-service-hash-${unUUIDRandom()}`,
    });

  const consigneUneCompletude = async (
    idService: string,
    date: string,
    detailMesures: { idMesure: string; statut: IdStatutMesure }[]
  ) =>
    trxJournal('journal_mss.evenements').insert({
      date,
      type: 'COMPLETUDE_SERVICE_MODIFIEE',
      donnees: { idService, detailMesures },
    });

  describe("concernant le nombre d'utilisateurs", () => {
    it("sait donner le nombre total d'inscription", async () => {
      await inscrisUnUtilisateur();
      await inscrisUnUtilisateur();

      const resultat = await adaptateur.recupereStatistiques();

      expect(resultat.utilisateurs.nombre).toBe(2);
    });

    it('ne considère que les utilisateurs ayants accepté les CGU', async () => {
      await inscrisUnUtilisateur();
      await inscrisUnUtilisateur(false);

      const resultat = await adaptateur.recupereStatistiques();

      expect(resultat.utilisateurs.nombre).toBe(1);
    });
  });

  it('sait donner le nombre de services', async () => {
    await ajouteUnService();
    await ajouteUnService();

    const resultat = await adaptateur.recupereStatistiques();

    expect(resultat.services.nombre).toBe(2);
  });

  describe('sur demande du nombre de vulnérabilité', () => {
    it('compte les mesures faites et en cours de la dernière complétude de chaque service', async () => {
      await consigneUneCompletude('service-1', '2026-11-05T08:00:00Z', [
        { idMesure: 'M1', statut: 'enCours' },
      ]);
      await consigneUneCompletude('service-1', '2026-11-01T08:00:00Z', [
        { idMesure: 'M1', statut: 'fait' },
        { idMesure: 'M2', statut: 'enCours' },
      ]);
      await consigneUneCompletude('service-1', '2026-11-10T08:00:00Z', [
        { idMesure: 'M1', statut: 'fait' },
        { idMesure: 'M2', statut: 'fait' },
        { idMesure: 'M3', statut: 'fait' },
      ]);
      await consigneUneCompletude('service-2', '2026-11-05T08:00:00Z', [
        { idMesure: 'M1', statut: 'enCours' },
      ]);

      const resultat = await adaptateur.recupereStatistiques();

      expect(resultat.vulnerabilites.nombre).toBe(4);
    });

    it('ne prend en compte que les statuts "fait" et "enCours"', async () => {
      await consigneUneCompletude('service-1', '2026-11-10T08:00:00Z', [
        { idMesure: 'M1', statut: 'fait' },
        { idMesure: 'M2', statut: 'enCours' },
        { idMesure: 'M3', statut: 'aLancer' },
        { idMesure: 'M4', statut: 'nonFait' },
      ]);

      const resultat = await adaptateur.recupereStatistiques();

      expect(resultat.vulnerabilites.nombre).toBe(2);
    });

    it('compte zéro mesure pour une complétude sans détail des mesures', async () => {
      await trxJournal('journal_mss.evenements').insert({
        date: '2026-11-10T08:00:00Z',
        type: 'COMPLETUDE_SERVICE_MODIFIEE',
        donnees: { idService: 'service-1' },
      });

      const resultat = await adaptateur.recupereStatistiques();

      expect(resultat.vulnerabilites.nombre).toBe(0);
    });

    it('compte les mesures des services supprimés, comme l’observatoire', async () => {
      await consigneUneCompletude('service-supprime', '2026-11-10T08:00:00Z', [
        { idMesure: 'M1', statut: 'fait' },
      ]);
      await trxJournal('journal_mss.evenements').insert({
        date: '2026-11-11T08:00:00Z',
        type: 'SERVICE_SUPPRIME',
        donnees: { idService: 'service-supprime' },
      });

      const resultat = await adaptateur.recupereStatistiques();

      expect(resultat.vulnerabilites.nombre).toBe(1);
    });
  });
});
