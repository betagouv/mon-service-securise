export const up = (knex) => knex.schema.dropTable('superviseurs');

export const down = (knex) =>
  knex.schema.createTable('superviseurs', (table) => {
    table.uuid('id_superviseur').notNullable();
    table.string('siret_hash').notNullable();
    table.jsonb('donnees');
    table.primary(['siret_hash', 'id_superviseur']);
  });
