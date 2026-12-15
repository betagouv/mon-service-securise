import express from 'express';
import { z } from 'zod';
import { valideBody } from '../../http/validePayloads.js';
import { schemaDeleteTagMesures } from './routesConnecteApiUtilisateurTagsMesures.schema.js';
import { DepotDonnees } from '../../depotDonnees.interface.js';
import { RequestRouteConnecte } from './routesConnecte.types.js';

const routesConnecteApiUtilisateurTagsMesures = ({
  depotDonnees,
}: {
  depotDonnees: DepotDonnees;
}) => {
  const routes = express.Router();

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
    '/',
    valideBody(z.strictObject(schemaDeleteTagMesures())),
    async (_requete, reponse) => {
      reponse.sendStatus(200);
    }
  );

  return routes;
};

export { routesConnecteApiUtilisateurTagsMesures };
