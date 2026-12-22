import express, { RequestHandler } from 'express';
import { z } from 'zod';
import { DepotDonnees } from '../../depotDonnees.interface.js';
import { Middleware } from '../../http/middleware.interface.js';
import {
  Permissions,
  Rubriques,
} from '../../modeles/autorisations/gestionDroits.js';
import { valideBody } from '../../http/validePayloads.js';
import { RequestRouteConnecteService } from './routesConnecte.types.js';
import { DonneesTagsMesure } from '../../modeles/tagsMesure.js';
import { schemaPutTagsMesures } from './routesConnecteApiServiceTagsMesures.schema.js';
import { ServiceTagsMesures } from '../../tagsMesures/serviceTagsMesures.js';
import BusEvenements from '../../bus/busEvenements.js';

const { ECRITURE } = Permissions;
const { SECURISER } = Rubriques;

const exigeFeatureFlagTagsMesures: RequestHandler = (
  _requete,
  reponse,
  suite
) => {
  if (!reponse.locals.featureFlags?.avecTagsMesures) {
    reponse.sendStatus(404);
    return;
  }
  suite();
};

export const routesConnecteApiServiceTagsMesures = ({
  depotDonnees,
  busEvenements,
  middleware,
}: {
  depotDonnees: DepotDonnees;
  busEvenements: BusEvenements;
  middleware: Middleware;
}) => {
  const routes = express.Router();
  const serviceTagsMesures = new ServiceTagsMesures({
    depotDonnees,
    busEvenements,
  });

  routes.put(
    '/:id/tags-mesures',
    exigeFeatureFlagTagsMesures,
    middleware.verificationAcceptationCGU,
    middleware.trouveService({ [SECURISER]: ECRITURE }),
    valideBody(z.strictObject(schemaPutTagsMesures())),
    async (requete, reponse) => {
      const { service } = requete as unknown as RequestRouteConnecteService;
      const { mesures }: { mesures: DonneesTagsMesure[] } = requete.body;

      await serviceTagsMesures.applique(service.id, mesures);

      reponse.sendStatus(200);
    }
  );

  return routes;
};
