const nomTable = 'tags_mesures';

export const up = (knex) =>
  knex.schema.createTable(nomTable, (table) => {
    table
      .uuid('id_service')
      .notNullable()
      .references('id')
      .inTable('services')
      .onDelete('CASCADE');
    table.text('id_mesure').notNullable();
    table.jsonb('tags').notNullable().defaultTo('[]');
    table.primary(['id_service', 'id_mesure']);
  });

export const down = (knex) => knex.schema.dropTable(nomTable);
