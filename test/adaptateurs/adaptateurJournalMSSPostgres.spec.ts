import Knex from 'knex';
import ClientPgLite from 'knex-pglite';
import { AdaptateurJournalMSSPostgres } from '../../src/adaptateurs/adaptateurJournalMSSPostgres.ts';

describe("L'adaptateur Postgres du Journal MSS", () => {
  let knex: Knex.Knex;
  let trx: Knex.Knex.Transaction;

  beforeAll(async () => {
    knex = Knex({ client: ClientPgLite, dialect: 'postgres', connection: {} });
    await knex.schema.createSchema('journal_mss');
    await knex.schema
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
  });

  afterEach(async () => {
    await trx.rollback();
  });

  afterAll(async () => {
    await knex.destroy();
  });

  it('peut consigner un évènement', async () => {
    const journalMSS = new AdaptateurJournalMSSPostgres(trx);

    await journalMSS.consigneEvenement({
      date: new Date(),
      type: 'UN_TYPE',
      donnees: { a: 1 },
    });

    const evenements = await trx('journal_mss.evenements').select();

    expect(evenements).toEqual([
      {
        id: expect.any(String),
        date: expect.any(Date),
        type: 'UN_TYPE',
        donnees: {
          a: 1,
        },
      },
    ]);
  });

  describe("sur demande de l'évolution du nombre de services", () => {
    const unServiceCree = (idService: string, date: string) => ({
      date,
      type: 'NOUVEAU_SERVICE_CREE',
      donnees: { idService },
    });

    it('cumule les créations au fil des mois', async () => {
      const journalMSS = new AdaptateurJournalMSSPostgres(trx);
      await trx('journal_mss.evenements').insert([
        unServiceCree('S1', '2026-05-18T08:32:18.660Z'),
        unServiceCree('S2', '2026-06-25T08:32:14.474Z'),
        unServiceCree('S3', '2026-07-29T08:30:54.761Z'),
      ]);

      const resultat = await journalMSS.evolutionNombreServices([
        'S1',
        'S2',
        'S3',
      ]);

      expect(resultat).toEqual([
        { mois: '2026-05', total: 1 },
        { mois: '2026-06', total: 2 },
        { mois: '2026-07', total: 3 },
      ]);
    });

    it('additionne les créations du même mois', async () => {
      const journalMSS = new AdaptateurJournalMSSPostgres(trx);
      await trx('journal_mss.evenements').insert([
        unServiceCree('S1', '2026-05-02T10:00:00.000Z'),
        unServiceCree('S2', '2026-05-18T08:32:18.660Z'),
      ]);

      const resultat = await journalMSS.evolutionNombreServices(['S1', 'S2']);

      expect(resultat).toEqual([{ mois: '2026-05', total: 2 }]);
    });

    it('reporte le total sur les mois sans création', async () => {
      const journalMSS = new AdaptateurJournalMSSPostgres(trx);
      await trx('journal_mss.evenements').insert([
        unServiceCree('S1', '2026-01-15T10:00:00.000Z'),
        unServiceCree('S2', '2026-04-15T10:00:00.000Z'),
      ]);

      const resultat = await journalMSS.evolutionNombreServices(['S1', 'S2']);

      expect(resultat).toEqual([
        { mois: '2026-01', total: 1 },
        { mois: '2026-02', total: 1 },
        { mois: '2026-03', total: 1 },
        { mois: '2026-04', total: 2 },
      ]);
    });

    it('ne tient compte que des services demandés', async () => {
      const journalMSS = new AdaptateurJournalMSSPostgres(trx);
      await trx('journal_mss.evenements').insert([
        unServiceCree('S1', '2026-05-18T08:32:18.660Z'),
        unServiceCree('S-autre', '2026-05-19T08:32:18.660Z'),
      ]);

      const resultat = await journalMSS.evolutionNombreServices(['S1']);

      expect(resultat).toEqual([{ mois: '2026-05', total: 1 }]);
    });

    it('ne compte qu’une fois un service dont la création est consignée plusieurs fois', async () => {
      const journalMSS = new AdaptateurJournalMSSPostgres(trx);
      await trx('journal_mss.evenements').insert([
        unServiceCree('S1', '2026-05-18T08:32:18.660Z'),
        unServiceCree('S1', '2026-07-29T08:30:54.761Z'),
      ]);

      const resultat = await journalMSS.evolutionNombreServices(['S1']);

      expect(resultat).toEqual([{ mois: '2026-05', total: 1 }]);
    });

    it('ne tient compte que des évènements de création de service', async () => {
      const journalMSS = new AdaptateurJournalMSSPostgres(trx);
      await trx('journal_mss.evenements').insert([
        unServiceCree('S1', '2026-05-18T08:32:18.660Z'),
        {
          date: '2026-06-18T08:32:18.660Z',
          type: 'UN_AUTRE_TYPE',
          donnees: { idService: 'S1' },
        },
      ]);

      const resultat = await journalMSS.evolutionNombreServices(['S1']);

      expect(resultat).toEqual([{ mois: '2026-05', total: 1 }]);
    });

    it("ne retourne rien quand aucun service n'a été créé", async () => {
      const journalMSS = new AdaptateurJournalMSSPostgres(trx);

      expect(await journalMSS.evolutionNombreServices(['S1'])).toEqual([]);
    });

    it('ne retourne rien quand aucun service n’est demandé', async () => {
      const journalMSS = new AdaptateurJournalMSSPostgres(trx);
      await trx('journal_mss.evenements').insert([
        unServiceCree('S1', '2026-05-18T08:32:18.660Z'),
      ]);

      expect(await journalMSS.evolutionNombreServices([])).toEqual([]);
    });
  });

  describe("sur demande de l'évolution du nombre d'organisations", () => {
    const unServiceCree = (idService: string, date: string) => ({
      date,
      type: 'NOUVEAU_SERVICE_CREE',
      donnees: { idService },
    });

    it('ne compte une organisation qu’à la création de son premier service', async () => {
      const journalMSS = new AdaptateurJournalMSSPostgres(trx);
      await trx('journal_mss.evenements').insert([
        unServiceCree('S1', '2026-05-18T08:32:18.660Z'),
        unServiceCree('S2', '2026-07-29T08:30:54.761Z'),
      ]);

      const resultat = await journalMSS.evolutionNombreOrganisations([
        { idServiceHache: 'S1', siretHache: 'SIRET_A' },
        { idServiceHache: 'S2', siretHache: 'SIRET_A' },
      ]);

      expect(resultat).toEqual([{ mois: '2026-05', total: 1 }]);
    });

    it('cumule les organisations distinctes au fil des mois', async () => {
      const journalMSS = new AdaptateurJournalMSSPostgres(trx);
      await trx('journal_mss.evenements').insert([
        unServiceCree('S1', '2026-05-18T08:32:18.660Z'),
        unServiceCree('S2', '2026-06-25T08:32:14.474Z'),
        unServiceCree('S3', '2026-06-26T08:32:14.474Z'),
      ]);

      const resultat = await journalMSS.evolutionNombreOrganisations([
        { idServiceHache: 'S1', siretHache: 'SIRET_A' },
        { idServiceHache: 'S2', siretHache: 'SIRET_B' },
        { idServiceHache: 'S3', siretHache: 'SIRET_A' },
      ]);

      expect(resultat).toEqual([
        { mois: '2026-05', total: 1 },
        { mois: '2026-06', total: 2 },
      ]);
    });

    it('retient le premier service créé, quel que soit son ordre en base', async () => {
      const journalMSS = new AdaptateurJournalMSSPostgres(trx);
      await trx('journal_mss.evenements').insert([
        unServiceCree('S1', '2026-07-29T08:30:54.761Z'),
        unServiceCree('S2', '2026-05-18T08:32:18.660Z'),
      ]);

      const resultat = await journalMSS.evolutionNombreOrganisations([
        { idServiceHache: 'S1', siretHache: 'SIRET_A' },
        { idServiceHache: 'S2', siretHache: 'SIRET_A' },
      ]);

      expect(resultat[0]).toEqual({ mois: '2026-05', total: 1 });
    });

    it("ne retourne rien quand aucune organisation n'est demandée", async () => {
      const journalMSS = new AdaptateurJournalMSSPostgres(trx);

      expect(await journalMSS.evolutionNombreOrganisations([])).toEqual([]);
    });
  });

  describe('sur demande de la date de dernière mise à jour des services', () => {
    const unServiceModifie = (idService: string, date: string) => ({
      date,
      type: 'COMPLETUDE_SERVICE_MODIFIEE',
      donnees: { idService },
    });

    it('renvoie la date du dernier évènement pour un service', async () => {
      await trx('journal_mss.evenements').insert([
        unServiceModifie('S1', '2026-01-01T00:00:00.000Z'),
        unServiceModifie('S1', '2026-02-01T00:00:00.000Z'),
      ]);
      const journalMSS = new AdaptateurJournalMSSPostgres(trx);

      const resultat = await journalMSS.dateDerniereMiseAJourServices(['S1']);

      expect(resultat).toEqual([new Date('2026-02-01T00:00:00.000Z')]);
    });

    it('renvoie la date du dernier évènement pour chaque service', async () => {
      await trx('journal_mss.evenements').insert([
        unServiceModifie('S1', '2026-01-01T00:00:00.000Z'),
        unServiceModifie('S1', '2026-02-01T00:00:00.000Z'),
        unServiceModifie('S2', '2026-03-01T00:00:00.000Z'),
        unServiceModifie('S2', '2026-04-01T00:00:00.000Z'),
      ]);
      const journalMSS = new AdaptateurJournalMSSPostgres(trx);

      const resultat = await journalMSS.dateDerniereMiseAJourServices([
        'S1',
        'S2',
      ]);

      expect(resultat).toHaveLength(2);
      expect(resultat).toContainEqual(new Date('2026-02-01T00:00:00.000Z'));
      expect(resultat).toContainEqual(new Date('2026-04-01T00:00:00.000Z'));
    });

    it('renvoie plusieurs fois la même date si plusieurs service on été modifié en même temps', async () => {
      await trx('journal_mss.evenements').insert([
        unServiceModifie('S1', '2026-01-01T00:00:00.000Z'),
        unServiceModifie('S2', '2026-01-01T00:00:00.000Z'),
      ]);
      const journalMSS = new AdaptateurJournalMSSPostgres(trx);

      const resultat = await journalMSS.dateDerniereMiseAJourServices([
        'S1',
        'S2',
      ]);

      expect(resultat).toEqual([
        new Date('2026-01-01T00:00:00.000Z'),
        new Date('2026-01-01T00:00:00.000Z'),
      ]);
    });

    it('ne considere que les services passés en paramètres', async () => {
      await trx('journal_mss.evenements').insert([
        unServiceModifie('S1', '2026-01-01T00:00:00.000Z'),
        unServiceModifie('S-AUTRE', '2026-03-01T00:00:00.000Z'),
      ]);
      const journalMSS = new AdaptateurJournalMSSPostgres(trx);

      const resultat = await journalMSS.dateDerniereMiseAJourServices(['S1']);

      expect(resultat).toEqual([new Date('2026-01-01T00:00:00.000Z')]);
    });

    it("reste robuste si aucun service n'est passé en paramètre", async () => {
      await trx('journal_mss.evenements').insert([
        unServiceModifie('S1', '2026-01-01T00:00:00.000Z'),
        unServiceModifie('S2', '2026-03-01T00:00:00.000Z'),
      ]);
      const journalMSS = new AdaptateurJournalMSSPostgres(trx);

      const resultat = await journalMSS.dateDerniereMiseAJourServices([]);

      expect(resultat).toEqual([]);
    });
  });

  describe('sur demande du nombre de services créés sur une période', () => {
    const unServiceCree = (idService: string, date: string) => ({
      date,
      type: 'NOUVEAU_SERVICE_CREE',
      donnees: { idService },
    });

    it('retrouve les services créés sur la période incluant ceux des jours ciblés', async () => {
      const journalMSS = new AdaptateurJournalMSSPostgres(trx);
      await trx('journal_mss.evenements').insert([
        unServiceCree('S1', '2026-05-18T08:32:18.660Z'),
        unServiceCree('S2', '2026-05-20T08:32:14.474Z'),
        unServiceCree('S3', '2026-04-12T08:32:14.474Z'),
        unServiceCree('S4', '2026-05-22T18:32:14.474Z'),
      ]);

      const resultat = await journalMSS.servicesCreesDansIntervalle(
        ['S1', 'S2', 'S3', 'S4'],
        {
          debut: new Date('2026-05-18T09:32:14.474Z'),
          fin: new Date('2026-05-22T08:32:14.474Z'),
        }
      );

      expect(resultat).toEqual(['S1', 'S2', 'S4']);
    });

    it("ne retourne rien quand aucun service n'a été créé", async () => {
      const journalMSS = new AdaptateurJournalMSSPostgres(trx);

      expect(
        await journalMSS.servicesCreesDansIntervalle(['S1'], {
          debut: new Date('2026-05-18T09:32:14.474Z'),
          fin: new Date('2026-05-22T08:32:14.474Z'),
        })
      ).toEqual([]);
    });

    it('ne retourne rien quand aucun service n’est demandé', async () => {
      const journalMSS = new AdaptateurJournalMSSPostgres(trx);
      await trx('journal_mss.evenements').insert([
        unServiceCree('S1', '2026-05-18T08:32:18.660Z'),
      ]);

      expect(
        await journalMSS.servicesCreesDansIntervalle([], {
          debut: new Date('2026-05-18T09:32:14.474Z'),
          fin: new Date('2026-05-22T08:32:14.474Z'),
        })
      ).toEqual([]);
    });
  });

  describe("sur demande des évènements d'un service", () => {
    const unEvenement = (type: string, idService: string, date: string) => ({
      type,
      date: new Date(date),
      donnees: { idService },
    });

    it('fournit les évènements du service, pour les types demandés', async () => {
      const journalMSS = new AdaptateurJournalMSSPostgres(trx);
      const attendu = unEvenement('TYPE_A', 'S1', '2026-05-18T08:00:00.000Z');
      await trx('journal_mss.evenements').insert([
        attendu,
        unEvenement('TYPE_B', 'S1', '2026-05-19T08:00:00.000Z'),
        unEvenement('TYPE_A', 'S2', '2026-05-20T08:00:00.000Z'),
      ]);

      const resultat = await journalMSS.evenementsDuService('S1', ['TYPE_A']);

      expect(resultat).toEqual([attendu]);
    });

    it('accepte plusieurs types', async () => {
      const journalMSS = new AdaptateurJournalMSSPostgres(trx);
      await trx('journal_mss.evenements').insert([
        unEvenement('TYPE_A', 'S1', '2026-05-18T08:00:00.000Z'),
        unEvenement('TYPE_B', 'S1', '2026-05-19T08:00:00.000Z'),
      ]);

      const resultat = await journalMSS.evenementsDuService('S1', [
        'TYPE_A',
        'TYPE_B',
      ]);

      expect(resultat.map(({ type }) => type).sort()).toEqual([
        'TYPE_A',
        'TYPE_B',
      ]);
    });

    it('écarte les clés de données dont on ne veut pas', async () => {
      const journalMSS = new AdaptateurJournalMSSPostgres(trx);
      const evenement = unEvenement('TYPE_A', 'S1', '2026-05-18T08:00:00.000Z');
      await trx('journal_mss.evenements').insert({
        ...evenement,
        donnees: { idService: 'S1', utile: 1, lourd: [1, 2], detail: [3] },
      });

      const [{ donnees }] = await journalMSS.evenementsDuService(
        'S1',
        ['TYPE_A'],
        ['lourd', 'detail']
      );

      expect(donnees).toEqual({ idService: 'S1', utile: 1 });
    });
  });
});
