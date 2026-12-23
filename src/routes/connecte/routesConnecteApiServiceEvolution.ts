import express from 'express';
import { DepotDonnees } from '../../depotDonnees.interface.js';
import { Middleware } from '../../http/middleware.interface.js';
import { exigeFeatureFlagEvolutionService } from '../../http/exigeFeatureFlagEvolutionService.js';
import { AdaptateurHorloge } from '../../adaptateurs/adaptateurHorloge.js';
import { Autorisation } from '../../modeles/autorisations/autorisation.js';
import { ServiceEvolutionService } from '../../evolutionService/serviceEvolutionService.js';
import { ServiceFilActivite } from '../../evolutionService/serviceFilActivite.js';
import { RequestRouteConnecteService } from './routesConnecte.types.js';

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
  const serviceFilActivite = new ServiceFilActivite({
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

  routes.get(
    '/:id/evolution/activites',
    exigeFeatureFlagEvolutionService,
    middleware.trouveService(Autorisation.DROITS_VOIR_EVOLUTION),
    async (requete, reponse) => {
      const { service } = requete as unknown as RequestRouteConnecteService;

      reponse.json(await serviceFilActivite.activites(service));
    }
  );

  return routes;
};
