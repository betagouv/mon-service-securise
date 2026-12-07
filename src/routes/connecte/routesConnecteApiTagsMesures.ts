import express from 'express';

const routesConnecteApiTagsMesures = () => {
  const routes = express.Router();

  routes.use((_requete, reponse, suite) => {
    if (!reponse.locals.featureFlags?.avecTagsMesures) {
      reponse.sendStatus(404);
      return;
    }
    suite();
  });

  return routes;
};

export { routesConnecteApiTagsMesures };
