import { AdaptateurStatistiquesPostgres } from './adaptateurStatistiquesPostgres.js';
import { knexMSS } from '../bdd/knex.js';
import { knexJournalMSS } from '../bdd/knexJournal.js';
import { adaptateurStatistiquesMemoire } from './adaptateurStatistiquesMemoire.js';
import { adaptateurStatistiquesAvecCache } from './adaptateurStatistiquesAvecCache.js';

const DOUZE_HEURES_EN_MS = 12 * 60 * 60 * 1000;

const fabriqueAdaptateurStatistiques = () =>
  process.env.STATISTIQUES_PUBLIQUES_TYPE_ADAPTATEUR?.toLowerCase().trim() ===
  'postgres'
    ? adaptateurStatistiquesAvecCache(
        new AdaptateurStatistiquesPostgres({
          knex: knexMSS,
          knexJournal: knexJournalMSS,
        }),
        DOUZE_HEURES_EN_MS
      )
    : adaptateurStatistiquesMemoire;

export default fabriqueAdaptateurStatistiques;
