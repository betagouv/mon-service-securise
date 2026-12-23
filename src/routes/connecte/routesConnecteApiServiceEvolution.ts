import express, { RequestHandler } from 'express';
import { DepotDonnees } from '../../depotDonnees.interface.js';
import { Middleware } from '../../http/middleware.interface.js';
import { AdaptateurHorloge } from '../../adaptateurs/adaptateurHorloge.js';
import { Autorisation } from '../../modeles/autorisations/autorisation.js';
import { ServiceEvolutionService } from '../../evolutionService/serviceEvolutionService.js';
import { RequestRouteConnecteService } from './routesConnecte.types.js';

const exigeFeatureFlagEvolutionService: RequestHandler = (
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

export const routesConnecteApiServiceEvolution = ({
  depotDonnees,
  adaptateurHorloge,
  middleware,
}: {
  depotDonnees: DepotDonnees;
  adaptateurHorloge: AdaptateurHorloge;
  middleware: Middleware;
}) => {
  const routes = express.Router();
  const serviceEvolutionService = new ServiceEvolutionService({
    depotDonnees,
    adaptateurHorloge,
  });

  routes.get(
    '/:id/evolution',
    exigeFeatureFlagEvolutionService,
    middleware.trouveService(Autorisation.DROITS_VOIR_EVOLUTION),
    async (requete, reponse) => {
      const { service } = requete as unknown as RequestRouteConnecteService;

      reponse.json(await serviceEvolutionService.evolution(service));
    }
  );

  return routes;
};
