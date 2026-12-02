export const up = async (knex) => {
  await knex.raw(`
    INSERT INTO notifications_transactionnelles
      (id, id_acteur, id_destinataire, type, date, date_expiration, lue, metadonnees)
    SELECT
      gen_random_uuid(),
      NULL,
      (a.donnees ->> 'idUtilisateur')::uuid,
      CASE WHEN rappel.delai_avant_expiration_mois = 0
        THEN 'homologationExpiree'
        ELSE 'homologationBientotExpiree'
      END,
      rappel.date_prochain_envoi,
      rappel.date_rappel_suivant,
      false,
      jsonb_build_object(
        'idService', rappel.id_service,
        'dateExpirationHomologation',
        to_char(rappel.date_expiration_homologation AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
      )
    FROM (
      SELECT
        id_service,
        date_prochain_envoi,
        delai_avant_expiration_mois,
        LEAD(date_prochain_envoi) OVER parService AS date_rappel_suivant,
        MAX(date_prochain_envoi) FILTER (WHERE delai_avant_expiration_mois = 0) OVER parService AS date_expiration_homologation
      FROM notifications_expiration_homologation
      WINDOW parService AS (PARTITION BY id_service ORDER BY date_prochain_envoi ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING)
    ) rappel
    JOIN autorisations a
      ON (a.donnees ->> 'idService')::uuid = rappel.id_service
     AND (a.donnees ->> 'estProprietaire')::boolean = true
    WHERE NOT EXISTS (
      SELECT 1
      FROM notifications_transactionnelles existante
      WHERE existante.type IN ('homologationExpiree', 'homologationBientotExpiree')
        AND (existante.metadonnees ->> 'idService')::uuid = rappel.id_service
    )
  `);
};

export const down = async (knex) => {
  await knex('notifications_transactionnelles')
    .whereIn('type', ['homologationExpiree', 'homologationBientotExpiree'])
    .whereNull('id_acteur')
    .delete();
};
