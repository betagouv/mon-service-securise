const nomTable = 'activites_mesure';

export const up = (knex) =>
  knex.schema.alterTable(nomTable, (table) => {
    table.index(['id_service', 'date']);
  });

export const down = (knex) =>
  knex.schema.alterTable(nomTable, (table) => {
    table.dropIndex(['id_service', 'date']);
  });
