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
  middleware,
}: {
  depotDonnees: DepotDonnees;
  middleware: Middleware;
}) => {
  const routes = express.Router();

  routes.put(
    '/:id/tags-mesures',
    exigeFeatureFlagTagsMesures,
    middleware.verificationAcceptationCGU,
    middleware.trouveService({ [SECURISER]: ECRITURE }),
    valideBody(z.strictObject(schemaPutTagsMesures())),
    async (requete, reponse) => {
      const { service } = requete as unknown as RequestRouteConnecteService;
      const { mesures }: { mesures: DonneesTagsMesure[] } = requete.body;

      const tagsDuService = await depotDonnees.tagsDuService(service.id);
      mesures.forEach(({ idMesure, tags }) =>
        tagsDuService.applique(idMesure, tags)
      );
      await depotDonnees.sauvegardeTagsDesServices([tagsDuService]);

      reponse.sendStatus(200);
    }
  );

  return routes;
};
