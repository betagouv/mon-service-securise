import express from 'express';
import { z } from 'zod';
import { valideBody, valideParams } from '../../http/validePayloads.js';
import {
  schemaParamsTag,
  schemaPatchTagMesures,
} from './routesConnecteApiUtilisateurTagsMesures.schema.js';
import { DepotDonnees } from '../../depotDonnees.interface.js';
import BusEvenements from '../../bus/busEvenements.js';
import { RequestRouteConnecte } from './routesConnecte.types.js';
import { ServiceTagsMesures } from '../../tagsMesures/serviceTagsMesures.js';

const routesConnecteApiUtilisateurTagsMesures = ({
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

  routes.get('/', async (requete, reponse) => {
    const { idUtilisateurCourant } = requete as RequestRouteConnecte;
    reponse.json(await depotDonnees.tagsDeUtilisateur(idUtilisateurCourant));
  });

  routes.get('/details', async (requete, reponse) => {
    const { idUtilisateurCourant } = requete as RequestRouteConnecte;
    const tagsDetailles =
      await depotDonnees.tagsDetaillesDeUtilisateur(idUtilisateurCourant);
    reponse.json(tagsDetailles);
  });

  routes.delete(
    '/:tag',
    valideParams(z.strictObject(schemaParamsTag())),
    async (requete, reponse) => {
      const { idUtilisateurCourant } =
        requete as unknown as RequestRouteConnecte;
      const { tag } = requete.params;

      await serviceTagsMesures.supprime(idUtilisateurCourant, tag);

      reponse.sendStatus(200);
    }
  );

  routes.patch(
    '/:tag',
    valideParams(z.strictObject(schemaParamsTag())),
    valideBody(z.strictObject(schemaPatchTagMesures())),
    async (requete, reponse) => {
      const { idUtilisateurCourant } =
        requete as unknown as RequestRouteConnecte;
      const { tag } = requete.params;
      const { apres } = requete.body;

      await serviceTagsMesures.renomme(idUtilisateurCourant, tag, apres);

      reponse.sendStatus(200);
    }
  );

  return routes;
};

export { routesConnecteApiUtilisateurTagsMesures };
