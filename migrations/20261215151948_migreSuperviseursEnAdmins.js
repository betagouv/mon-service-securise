export const up = async (knex) => {
  await knex.raw(`
    CREATE TABLE superviseurs_migres_en_admin AS
    SELECT s.id_superviseur AS id_utilisateur, s.siret_hash, s.donnees
    FROM superviseurs s
    WHERE NOT EXISTS (
      SELECT 1
      FROM admins_organisations a
      WHERE a.id_utilisateur = s.id_superviseur
        AND a.siret_hash = s.siret_hash
    )
  `);

  await knex.raw(`
    INSERT INTO admins_organisations (id_utilisateur, siret_hash, donnees)
    SELECT id_superviseur, siret_hash, donnees
    FROM superviseurs
    ON CONFLICT DO NOTHING
  `);

  await knex.raw(`
    UPDATE autorisations
    SET donnees = ((donnees::jsonb - 'estSuperviseur') || '{"estAdmin": true}')::json
    WHERE (donnees ->> 'estSuperviseur')::boolean = true
  `);

  await knex.raw('DELETE FROM superviseurs');
};

export const down = async () => {
  // Les données ne sont pas restaurées : une fois copiés dans admins_organisations,
  // on ne distingue plus les périmètres venant d'un superviseur de ceux d'un admin.
};
