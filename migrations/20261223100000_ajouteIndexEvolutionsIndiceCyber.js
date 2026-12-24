const nomTable = 'evolutions_indice_cyber';

export const up = (knex) =>
  knex.schema.alterTable(nomTable, (table) => {
    table.index(['id_service', 'date']);
  });

export const down = (knex) =>
  knex.schema.alterTable(nomTable, (table) => {
    table.dropIndex(['id_service', 'date']);
  });
