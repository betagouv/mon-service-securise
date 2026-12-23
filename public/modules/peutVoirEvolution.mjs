import lisDonneesPartagees from './donneesPartagees.mjs';

const RUBRIQUES = ['DECRIRE', 'SECURISER', 'HOMOLOGUER', 'RISQUES', 'CONTACTS'];

const peutVoirEvolution = (autorisationsService) =>
  !!lisDonneesPartagees('feature-flags').avecEvolutionService &&
  RUBRIQUES.every((rubrique) => !autorisationsService[rubrique].estMasque);

export default peutVoirEvolution;
