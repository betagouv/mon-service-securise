import express from 'express';
import { z } from 'zod';
import { valideBody } from '../../http/validePayloads.js';
import {
  schemaDeleteTagMesures,
  schemaPatchTagMesures,
} from './routesConnecteApiUtilisateurTagsMesures.schema.js';
import { DepotDonnees } from '../../depotDonnees.interface.js';
import { RequestRouteConnecte } from './routesConnecte.types.js';
import { Tag } from '../../modeles/tagsMesure.js';
import { UUID } from '../../typesBasiques.js';

/* eslint-disable no-await-in-loop */
/* eslint-disable no-restricted-syntax */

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
    async (requete, reponse) => {
      const { tag, idServices } = requete.body as {
        tag: Tag;
        idServices: UUID[];
      };

      const { idUtilisateurCourant } = requete as RequestRouteConnecte;
      const tagsMesures = await depotDonnees.tagsDesMesuresDesServices(
        idUtilisateurCourant,
        idServices
      );

      for (const tagsMesure of tagsMesures) {
        tagsMesure.supprime(tag);
        const { idService } = tagsMesure.donnees();
        await depotDonnees.sauvegardeTagsMesures(idService, [tagsMesure]);
      }

      reponse.sendStatus(200);
    }
  );

  routes.patch(
    '/',
    valideBody(z.strictObject(schemaPatchTagMesures())),
    async (requete, reponse) => {
      const { avant, apres, idServices } = requete.body as {
        avant: Tag;
        apres: Tag;
        idServices: UUID[];
      };

      const { idUtilisateurCourant } = requete as RequestRouteConnecte;
      const tagsMesures = await depotDonnees.tagsDesMesuresDesServices(
        idUtilisateurCourant,
        idServices
      );

      for (const tagsMesure of tagsMesures) {
        tagsMesure.renomme(avant, apres);
        const { idService } = tagsMesure.donnees();
        await depotDonnees.sauvegardeTagsMesures(idService, [tagsMesure]);
      }

      reponse.sendStatus(200);
    }
  );

  return routes;
};

export { routesConnecteApiUtilisateurTagsMesures };
