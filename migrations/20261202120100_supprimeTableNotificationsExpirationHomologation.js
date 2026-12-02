const nomTable = 'notifications_expiration_homologation';

export const up = async (knex) => knex.schema.dropTable(nomTable);

export const down = async (knex) =>
  knex.schema.createTable(nomTable, (table) => {
    table.uuid('id');
    table.primary('id');
    table.uuid('id_service');
    table.datetime('date_prochain_envoi');
    table.integer('delai_avant_expiration_mois');
  });
