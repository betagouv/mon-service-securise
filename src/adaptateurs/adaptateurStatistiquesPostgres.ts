import Knex from 'knex';
import {
  AdaptateurStatistiques,
  NombrePourStatistiquesPubliques,
} from './adaptateurStatistiques.interface.js';

export class AdaptateurStatistiquesPostgres implements AdaptateurStatistiques {
  private readonly knex: Knex.Knex;
  private readonly knexJournal: Knex.Knex;

  constructor({
    knex,
    knexJournal,
  }: {
    knex: Knex.Knex;
    knexJournal: Knex.Knex;
  }) {
    this.knex = knex;
    this.knexJournal = knexJournal;
  }

  private async nombreUtilisateurs(): Promise<NombrePourStatistiquesPubliques> {
    const idUtilisateur = this.knexJournal.raw("donnees->>'idUtilisateur'");

    const inscriptions = this.knexJournal('journal_mss.evenements')
      .select({ idUtilisateur })
      .where('type', 'NOUVEL_UTILISATEUR_INSCRIT')
      .as('creation');

    const acceptationsCGU = this.knexJournal('journal_mss.evenements')
      .select({ idUtilisateur })
      .where('type', 'CGU_ACCEPTEES')
      .groupBy(idUtilisateur)
      .as('acceptation');

    return (
      await this.knexJournal
        .from(inscriptions)
        .innerJoin(
          acceptationsCGU,
          'creation.idUtilisateur',
          'acceptation.idUtilisateur'
        )
        .count('* as nombre')
    )[0] as NombrePourStatistiquesPubliques;
  }

  private async nombreServices(): Promise<NombrePourStatistiquesPubliques> {
    return (
      await this.knex('services').count('* as nombre')
    )[0] as NombrePourStatistiquesPubliques;
  }

  private async nombreVulnerabilites(): Promise<NombrePourStatistiquesPubliques> {
    const { rows } = await this.knexJournal.raw(`
      SELECT COUNT(*)::int AS nombre
      FROM (SELECT DISTINCT ON (donnees->>'idService') donnees
            FROM journal_mss.evenements
            WHERE type = 'COMPLETUDE_SERVICE_MODIFIEE'
            ORDER BY donnees->>'idService', date DESC) derniere_completude,
           jsonb_array_elements(COALESCE((derniere_completude.donnees->'detailMesures')::jsonb, '[]'::jsonb)) mesure
      WHERE mesure->>'statut' IN ('fait', 'enCours')
    `);
    return rows[0] as NombrePourStatistiquesPubliques;
  }

  async recupereStatistiques() {
    const utilisateurs = await this.nombreUtilisateurs();
    const services = await this.nombreServices();
    const vulnerabilites = await this.nombreVulnerabilites();

    return {
      utilisateurs,
      services,
      vulnerabilites,
    };
  }
}
