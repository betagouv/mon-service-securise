import express from 'express';
import { z } from 'zod';
import { valideBody } from '../../http/validePayloads.js';
import { DepotDonnees } from '../../depotDonnees.interface.js';
import { RequestRouteConnecte } from './routesConnecte.types.js';
import {
  Permissions,
  Rubriques,
} from '../../modeles/autorisations/gestionDroits.js';
import { UUID } from '../../typesBasiques.js';
import { schemaPatchTagsMesuresDesServices } from './routesConnecteApiServicesTagsMesures.schema.js';

const { ECRITURE } = Permissions;
const { SECURISER } = Rubriques;

const routesConnecteApiServicesTagsMesures = ({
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

  routes.patch(
    '/',
    valideBody(z.strictObject(schemaPatchTagsMesuresDesServices())),
    async (requete, reponse) => {
      const { idUtilisateurCourant } =
        requete as unknown as RequestRouteConnecte;
      const { services } = requete.body;
      const idsServices = services.map(({ idService }) => idService as UUID);

      const aLesDroits = await depotDonnees.accesAutoriseAUneListeDeService(
        idUtilisateurCourant,
        idsServices,
        { [SECURISER]: ECRITURE }
      );
      if (!aLesDroits) {
        reponse.sendStatus(403);
        return;
      }

      const tagsDesServices = await depotDonnees.tagsDesServices(idsServices);
      tagsDesServices.forEach((tagsDuService) => {
        const { mesures } = services.find(
          ({ idService }) => idService === tagsDuService.idService
        )!;
        mesures.forEach(({ idMesure, ajoutes, retires }) =>
          tagsDuService.modifie(idMesure, { ajoutes, retires })
        );
      });
      await depotDonnees.sauvegardeTagsDesServices(tagsDesServices);

      reponse.sendStatus(200);
    }
  );

  return routes;
};

export { routesConnecteApiServicesTagsMesures };
