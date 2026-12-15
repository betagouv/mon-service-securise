import express from 'express';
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

  return routes;
};

export { routesConnecteApiUtilisateurTagsMesures };
