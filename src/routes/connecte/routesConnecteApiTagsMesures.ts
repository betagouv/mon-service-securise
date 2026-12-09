import express from 'express';
import { z } from 'zod';
import { DepotDonnees } from '../../depotDonnees.interface.js';
import { Middleware } from '../../http/middleware.interface.js';
import {
  Permissions,
  Rubriques,
} from '../../modeles/autorisations/gestionDroits.js';
import { valideBody } from '../../http/validePayloads.js';
import {
  RequestRouteConnecte,
  RequestRouteConnecteService,
} from './routesConnecte.types.js';
import { DonneesTagsMesure, TagsMesure } from '../../modeles/tagsMesure.js';
import { schemaPutTagsMesures } from './routesConnecteApiTagsMesures.schema.js';

const { ECRITURE } = Permissions;
const { SECURISER } = Rubriques;

const routesConnecteApiTagsMesures = ({
  depotDonnees,
  middleware,
}: {
  depotDonnees: DepotDonnees;
  middleware: Middleware;
}) => {
  const routes = express.Router();

  routes.use((_requete, reponse, suite) => {
    if (!reponse.locals.featureFlags?.avecTagsMesures) {
      reponse.sendStatus(404);
      return;
    }
    suite();
  });

  routes.get('/utilisateur', async (requete, reponse) => {
    const { idUtilisateurCourant } = requete as RequestRouteConnecte;
    reponse.json(await depotDonnees.tagsDeUtilisateur(idUtilisateurCourant));
  });

  routes.put(
    '/service/:id',
    middleware.trouveService({ [SECURISER]: ECRITURE }),
    valideBody(z.strictObject(schemaPutTagsMesures())),
    async (requete, reponse) => {
      const { service } = requete as unknown as RequestRouteConnecteService;
      const { mesures }: { mesures: DonneesTagsMesure[] } = requete.body;

      await depotDonnees.sauvegardeTagsMesures(
        service.id,
        mesures.map(({ idMesure, tags }) =>
          TagsMesure.hydrate(service.id, { idMesure, tags })
        )
      );

      reponse.sendStatus(200);
    }
  );

  return routes;
};

export { routesConnecteApiTagsMesures };
