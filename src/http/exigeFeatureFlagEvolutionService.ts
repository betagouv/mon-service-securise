import { RequestHandler } from 'express';

export const exigeFeatureFlagEvolutionService: RequestHandler = (
  _requete,
  reponse,
  suite
) => {
  if (!reponse.locals.featureFlags?.avecEvolutionService) {
    reponse.sendStatus(404);
    return;
  }
  suite();
};
