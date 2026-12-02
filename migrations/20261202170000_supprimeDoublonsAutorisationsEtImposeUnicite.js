export const up = async (knex) => {
  await knex.raw(`
    DELETE FROM autorisations
    WHERE id IN (
      SELECT id
      FROM (
        SELECT id,
               donnees::jsonb AS donnees,
               FIRST_VALUE(donnees::jsonb) OVER couple AS donnees_conservees,
               ROW_NUMBER() OVER couple AS rang
        FROM autorisations
        WINDOW couple AS (
          PARTITION BY (donnees ->> 'idService')::uuid,
                       (donnees ->> 'idUtilisateur')::uuid
          ORDER BY id
        )
      ) autorisations_par_couple
      WHERE rang > 1
        AND donnees = donnees_conservees
    )
  `);

  await knex.raw(`
    CREATE UNIQUE INDEX autorisations_id_service_id_utilisateur_unique
      ON autorisations (
        ((donnees ->> 'idService')::uuid),
        ((donnees ->> 'idUtilisateur')::uuid)
      )
  `);
};

export const down = async (knex) => {
  await knex.raw('DROP INDEX autorisations_id_service_id_utilisateur_unique');
};
