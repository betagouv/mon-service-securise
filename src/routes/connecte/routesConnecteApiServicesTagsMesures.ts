import express from 'express';
import { z } from 'zod';
import { valideBody } from '../../http/validePayloads.js';
import { DepotDonnees } from '../../depotDonnees.interface.js';
import BusEvenements from '../../bus/busEvenements.js';
import { RequestRouteConnecte } from './routesConnecte.types.js';
import { schemaPatchTagsMesuresDesServices } from './routesConnecteApiServicesTagsMesures.schema.js';
import {
  ModificationsTagsDuService,
  ServiceTagsMesures,
} from '../../tagsMesures/serviceTagsMesures.js';
import { ErreurDroitsInsuffisantsPourModifierLesTags } from '../../erreurs.js';

const routesConnecteApiServicesTagsMesures = ({
  depotDonnees,
  busEvenements,
}: {
  depotDonnees: DepotDonnees;
  busEvenements: BusEvenements;
}) => {
  const routes = express.Router();
  const serviceTagsMesures = new ServiceTagsMesures({
    depotDonnees,
    busEvenements,
  });

  routes.use((_requete, reponse, suite) => {
    if (!reponse.locals.featureFlags?.avecTagsMesures) {
      reponse.sendStatus(404);
      return;
    }
    suite();
  });

  routes.patch(
    '/',
    valideBody(z.strictObject(schemaPatchTagsMesuresDesServices())),
    async (requete, reponse) => {
      const { idUtilisateurCourant } =
        requete as unknown as RequestRouteConnecte;
      const services = requete.body.services as ModificationsTagsDuService[];

      try {
        await serviceTagsMesures.modifie(idUtilisateurCourant, services);
        reponse.sendStatus(200);
      } catch (e) {
        if (e instanceof ErreurDroitsInsuffisantsPourModifierLesTags) {
          reponse.sendStatus(403);
          return;
        }
        throw e;
      }
    }
  );

  return routes;
};

export { routesConnecteApiServicesTagsMesures };
