import express from 'express';
import { z } from 'zod';
import {
  Permissions,
  premiereRouteDisponible,
  Rubriques,
} from '../../modeles/autorisations/gestionDroits.js';
import { Autorisation } from '../../modeles/autorisations/autorisation.js';
import { dateYYYYMMDD } from '../../utilitaires/date.js';
import { VersionService } from '../../modeles/versionService.js';
import { valideQuery } from '../../http/validePayloads.js';
import { exigeFeatureFlagEvolutionService } from '../../http/exigeFeatureFlagEvolutionService.js';

const { LECTURE, ECRITURE } = Permissions;
const { CONTACTS, SECURISER, RISQUES, HOMOLOGUER, DECRIRE } = Rubriques;

const routesConnectePageService = ({
  middleware,
  referentiel,
  depotDonnees,
  adaptateurCsv,
  adaptateurGestionErreur,
  adaptateurHorloge,
}) => {
  const routes = express.Router();
  const departements = referentiel.departements();

  routes.get(
    '/:id',
    middleware.trouveService({}),
    middleware.chargeAutorisationsService,
    async (requete, reponse) => {
      const { autorisationService, service } = requete;

      const routesDesSuggestions =
        requete.service.routesDesSuggestionsActions();

      const routeRedirection = premiereRouteDisponible(
        autorisationService,
        service,
        routesDesSuggestions
      );

      if (!routeRedirection) {
        reponse.redirect('/tableauDeBord');
        return;
      }

      reponse.redirect(`/service/${requete.params.id}${routeRedirection}`);
    }
  );

  routes.get(
    '/:id/descriptionService',
    middleware.trouveService({ [DECRIRE]: LECTURE }),
    middleware.chargeAutorisationsService,
    (requete, reponse) => {
      const { service } = requete;

      const estLectureSeule =
        reponse.locals.autorisationsService?.DECRIRE?.estLectureSeule;

      const template =
        service.version() === 'v2'
          ? 'service/pagesService'
          : 'service/descriptionService';

      reponse.render(template, {
        referentiel: service.referentiel,
        service,
        etapeActive: 'descriptionService',
        departements,
        ...(estLectureSeule && {
          niveauRecommandeLectureSeule: service.estimeNiveauDeSecurite(),
        }),
      });
    }
  );

  routes.get(
    '/:id/mesures',
    middleware.trouveService({ [SECURISER]: LECTURE }),
    middleware.chargeAutorisationsService,
    middleware.chargeExplicationRisquesV2,
    async (requete, reponse) => {
      const { service } = requete;

      reponse.render('service/pagesService', {
        referentiel: service.referentiel,
        service,
        etapeActive: 'mesures',
      });
    }
  );

  routes.get(
    '/:id/mesures/export.csv',
    valideQuery(
      z.strictObject({
        avecDonneesAdditionnelles: z.stringbool().optional(),
        avecReferentielsExternes: z.stringbool().optional(),
        timestamp: z.string().optional(),
      })
    ),
    middleware.trouveService({ [SECURISER]: LECTURE }),
    async (requete, reponse) => {
      const { service } = requete;
      const { avecDonneesAdditionnelles, avecReferentielsExternes } =
        requete.query;

      try {
        const contributeurs = Object.fromEntries(
          service.contributeurs.map((c) => [c.idUtilisateur, c.prenomNom()])
        );
        const bufferCsv = await adaptateurCsv.genereCsvMesures(
          service.mesures.enrichiesAvecDonneesPersonnalisees(),
          contributeurs,
          avecDonneesAdditionnelles,
          service.referentiel,
          true,
          avecReferentielsExternes
        );

        const s = service
          .nomService()
          .substring(0, 30)
          .replace(/[^a-zA-Z ]/g, '');
        const date = dateYYYYMMDD(adaptateurHorloge.maintenant());
        const perimetre = avecDonneesAdditionnelles ? 'avec' : 'sans';
        const fichier = `${s} Liste mesures ${perimetre} données additionnelles ${date}.csv`;
        const uriFichier = encodeURIComponent(fichier);

        reponse
          .contentType('text/csv;charset=utf-8')
          .set(
            'Content-Disposition',
            `attachment; filename="${fichier}"; filename*=UTF-8''${uriFichier}`
          )
          .send(bufferCsv);
      } catch (e) {
        adaptateurGestionErreur.logueErreur(e);
        reponse.sendStatus(424);
      }
    }
  );

  routes.get(
    '/:id/risques/export.csv',
    middleware.trouveService({ [RISQUES]: LECTURE }),
    async (requete, reponse) => {
      const { service } = requete;

      try {
        const bufferCsv = await adaptateurCsv.genereCsvRisquesV1(
          service.risques.toJSON(),
          referentiel
        );

        const s = service
          .nomService()
          .substring(0, 30)
          .replace(/[^a-zA-Z ]/g, '');
        const date = dateYYYYMMDD(adaptateurHorloge.maintenant());
        const fichier = `${s} Liste anciens risques ${date}.csv`;
        const uriFichier = encodeURIComponent(fichier);

        reponse
          .contentType('text/csv;charset=utf-8')
          .set(
            'Content-Disposition',
            `attachment; filename="${fichier}"; filename*=UTF-8''${uriFichier}`
          )
          .send(bufferCsv);
      } catch (e) {
        adaptateurGestionErreur.logueErreur(e);
        reponse.sendStatus(424);
      }
    }
  );

  routes.get(
    '/:id/indiceCyber',
    middleware.trouveService(Autorisation.DROITS_VOIR_INDICE_CYBER),
    middleware.chargeAutorisationsService,
    async (requete, reponse) => {
      const { service } = requete;

      reponse.render('service/pagesService', {
        service,
        etapeActive: 'indiceCyber',
        referentiel: service.referentiel,
      });
    }
  );

  routes.get(
    '/:id/evolution',
    exigeFeatureFlagEvolutionService,
    middleware.trouveService(Autorisation.DROITS_VOIR_EVOLUTION),
    middleware.chargeAutorisationsService,
    (requete, reponse) => {
      const { service } = requete;

      reponse.render('service/pagesService', {
        service,
        etapeActive: 'evolution',
        referentiel: service.referentiel,
      });
    }
  );

  routes.get(
    '/:id/rolesResponsabilites',
    middleware.trouveService({ [CONTACTS]: LECTURE }),
    middleware.chargeAutorisationsService,
    (requete, reponse) => {
      const { service } = requete;
      reponse.render('service/pagesService', {
        service,
        etapeActive: 'rolesResponsabilites',
        referentiel: service.referentiel,
      });
    }
  );

  routes.get(
    '/:id/risques',
    middleware.trouveService({ [RISQUES]: LECTURE }),
    middleware.chargeAutorisationsService,
    (requete, reponse) => {
      const { service } = requete;

      reponse.render('service/pagesService', {
        referentiel: service.referentiel,
        service,
        etapeActive: 'risques',
      });
    }
  );

  routes.get(
    '/:id/dossiers',
    middleware.trouveService({ [HOMOLOGUER]: LECTURE }),
    middleware.chargeAutorisationsService,
    (requete, reponse) => {
      const { service } = requete;

      reponse.render('service/pagesService', {
        service,
        etapeActive: 'dossiers',
        referentiel: service.referentiel,
      });
    }
  );

  routes.get(
    '/:id/homologation/edition/etape/:idEtape',
    middleware.trouveService({ [HOMOLOGUER]: LECTURE }),
    middleware.chargeAutorisationsService,
    (requete, reponse) => {
      const { service } = requete;
      const { idEtape } = requete.params;

      if (!referentiel.etapeExiste(idEtape)) {
        reponse.status(404).send('Étape inconnue');
        return;
      }

      reponse.render('service/pagesService', {
        service,
        etapeActive: 'dossiers',
        referentiel: service.referentiel,
      });
    }
  );

  routes.get('/v2/creation', async (requete, reponse) => {
    const utilisateur = await depotDonnees.utilisateur(
      requete.idUtilisateurCourant
    );
    const entite = utilisateur.entite.siret ? utilisateur.entite : undefined;
    reponse.render('service/creation-v2', { entite });
  });

  routes.get(
    '/:id/simulation-referentiel-v2',
    middleware.trouveService({ [DECRIRE]: ECRITURE, [SECURISER]: ECRITURE }),
    async (requete, reponse) => {
      const { service } = requete;

      if (service.version() === VersionService.v2) {
        reponse.sendStatus(400);
        return;
      }

      await depotDonnees.ajouteSimulationMigrationReferentielSiNecessaire(
        service
      );

      reponse.render('service/simulation-referentiel-v2', {
        idService: service.id,
      });
    }
  );

  return routes;
};

export default routesConnectePageService;
