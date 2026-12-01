import testeurMSS from '../testeurMSS.js';
import { unDossier } from '../../constructeurs/constructeurDossier.js';
import {
  unService,
  unServiceV2,
} from '../../constructeurs/constructeurService.js';
import Service from '../../../src/modeles/service.js';
import {
  Permissions,
  Rubriques,
} from '../../../src/modeles/autorisations/gestionDroits.js';
import { Autorisation } from '../../../src/modeles/autorisations/autorisation.js';
import * as Referentiel from '../../../src/referentiel.js';
import { creeReferentiel } from '../../../src/referentiel.js';
import { UUID } from '../../../src/typesBasiques.js';
import Dossier from '../../../src/modeles/dossier.js';
import { unUUID, unUUIDRandom } from '../../constructeurs/UUID.js';
import { uneAutorisation } from '../../constructeurs/constructeurAutorisation.js';
import { creeReferentielV2 } from '../../../src/referentielV2.ts';
import Utilisateur from '../../../src/modeles/utilisateur.ts';
import { unUtilisateur } from '../../constructeurs/constructeurUtilisateur.js';
import { donneesServiceDeTest } from '../../constructeurs/serviceDeTest.js';

const { ECRITURE, LECTURE } = Permissions;
const { HOMOLOGUER } = Rubriques;

describe('Le serveur MSS des routes /api/service/*', () => {
  const testeur = testeurMSS();

  beforeEach(() => testeur.initialise());

  describe('quand requête POST sur /api/service/:id/homologation/reprends', () => {
    let serviceARenvoyer: Service;

    beforeEach(() => {
      serviceARenvoyer = new Service(
        donneesServiceDeTest({
          id: '456',
          descriptionService: { nomService: 'un service' },
          dossiers: [{ id: '999' }],
        }),
        creeReferentiel()
      );
      testeur
        .middleware()
        // @ts-expect-error La méthode `reinitialise` devrait prendre des paramètres optionnels
        .reinitialise({ serviceARenvoyer });
      testeur.depotDonnees().ajouteDossierCourantSiNecessaire = async () => {};
      testeur.depotDonnees().service = async () => serviceARenvoyer;
    });

    it('recherche le service correspondant', async () => {
      await testeur
        .middleware()
        .verifieRechercheService(
          [{ niveau: LECTURE, rubrique: HOMOLOGUER }],
          testeur.app(),
          {
            url: '/api/service/456/homologation/reprends',
            method: 'post',
          }
        );
    });

    it("utilise le middleware de chargement de l'autorisation", async () => {
      await testeur
        .middleware()
        .verifieChargementDesAutorisations(testeur.app(), {
          url: '/api/service/456/homologation/reprends',
          method: 'post',
        });
    });

    it('jette une erreur si la payload est invalide', async () => {
      const { status } = await testeur.post(
        '/api/service/456/homologation/reprends',
        {
          etapeDemandee: 'pasUneEtape',
        }
      );

      expect(status).toBe(400);
    });

    it('ajoute un dossier courant au service si nécessaire', async () => {
      let idRecu;
      testeur.depotDonnees().ajouteDossierCourantSiNecessaire = async (
        idService: string
      ) => {
        idRecu = idService;
      };

      await testeur.post('/api/service/456/homologation/reprends', {
        etapeDemandee: 'autorite',
      });

      expect(idRecu).toBe('456');
    });

    it("retourne l'étape en cours si l'étape demandée est postérieure", async () => {
      const { body, status } = await testeur.post(
        '/api/service/456/homologation/reprends',
        { etapeDemandee: 'avis' }
      );

      expect(status).toBe(200);
      expect(body.etapeAAfficher).toBe('autorite');
    });

    it("redirige vers la dernière étape disponible si l'étape demandée n'est pas accessible pour l'utilisateur", async () => {
      serviceARenvoyer.dossierCourant = () => ({
        etapeCourante: () => 'recapitulatif',
        // @ts-expect-error on mock l'étape de téléchargement
        dateTelechargement: { date: new Date() },
      });
      testeur.depotDonnees().service = async () => serviceARenvoyer;
      testeur.depotDonnees().autorisationACharger = uneAutorisation()
        .deContributeur()
        .construis();

      const { body } = await testeur.post(
        '/api/service/456/homologation/reprends',
        { etapeDemandee: 'recapitulatif' }
      );

      expect(body.etapeAAfficher).toBe('dateTelechargement');
    });

    it("retourne une 403 si aucun dossier courant, et que l'utilisateur n'a pas les droits pour en créer un", async () => {
      // @ts-expect-error On force un dossier courant vide
      serviceARenvoyer.dossierCourant = () => undefined;
      testeur.depotDonnees().autorisationACharger = uneAutorisation()
        .avecDroits({ [HOMOLOGUER]: LECTURE })
        .construis();

      const { status } = await testeur.post(
        '/api/service/456/homologation/reprends',
        { etapeDemandee: 'recapitulatif' }
      );
      expect(status).toBe(403);
    });
  });

  describe('quand requête PUT sur /api/service/:id/homologation/autorite', () => {
    beforeEach(() => {
      const serviceAvecDossier = new Service(
        donneesServiceDeTest({
          id: '456',
          descriptionService: { nomService: 'un service' },
          dossiers: [{ id: '999' }],
        })
      );
      testeur
        .middleware()
        // @ts-expect-error La méthode `reinitialise` devrait prendre des paramètres optionnels
        .reinitialise({ serviceARenvoyer: serviceAvecDossier });
      testeur.depotDonnees().enregistreDossier = async () => {};
    });

    it('recherche le service correspondant', async () => {
      await testeur
        .middleware()
        .verifieRechercheService(
          [{ niveau: ECRITURE, rubrique: HOMOLOGUER }],
          testeur.app(),
          {
            url: '/api/service/456/homologation/autorite',
            method: 'put',
          }
        );
    });

    it('recherche le dossier courant correspondant', async () => {
      await testeur.middleware().verifieRechercheDossierCourant(testeur.app(), {
        url: '/api/service/456/homologation/autorite',
        method: 'put',
      });
    });

    it('jette une erreur si le nom est invalide', async () => {
      const { status } = await testeur.put(
        '/api/service/456/homologation/autorite',
        { nom: undefined, fonction: 'RSSI' }
      );

      expect(status).toBe(400);
    });

    it('jette une erreur si la fonction est invalide', async () => {
      const { status } = await testeur.put(
        '/api/service/456/homologation/autorite',
        { nom: 'Jean Duj', fonction: undefined }
      );

      expect(status).toBe(400);
    });

    it("utilise le dépôt pour enregistrer l'autorité d'homologation", async () => {
      let depotAppele = false;

      testeur.depotDonnees().enregistreDossier = async (
        idHomologation: UUID,
        dossier: Dossier
      ) => {
        depotAppele = true;
        expect(idHomologation).toEqual('456');
        expect(dossier.autorite.nom).toEqual('Jean Dupond');
        expect(dossier.autorite.fonction).toEqual('RSSI');
      };

      await testeur.put('/api/service/456/homologation/autorite', {
        nom: 'Jean Dupond',
        fonction: 'RSSI',
      });

      expect(depotAppele).toBe(true);
    });
  });

  describe('quand requête PUT sur /api/service/:id/homologation/decision', () => {
    beforeEach(() => {
      const serviceAvecDossier = new Service(
        donneesServiceDeTest({
          id: '456',
          descriptionService: { nomService: 'un service' },
          dossiers: [{ id: '999' }],
        })
      );
      testeur
        .middleware()
        // @ts-expect-error La méthode `reinitialise` devrait prendre des paramètres optionnels
        .reinitialise({ serviceARenvoyer: serviceAvecDossier });
      testeur.depotDonnees().enregistreDossier = async () => {};
      testeur.referentiel().recharge({ echeancesRenouvellement: { unAn: {} } });
    });

    it('recherche le service correspondant', async () => {
      await testeur
        .middleware()
        .verifieRechercheService(
          [{ niveau: ECRITURE, rubrique: HOMOLOGUER }],
          testeur.app(),
          {
            url: '/api/service/456/homologation/decision',
            method: 'put',
          }
        );
    });

    it('recherche le dossier courant correspondant', async () => {
      await testeur.middleware().verifieRechercheDossierCourant(testeur.app(), {
        url: '/api/service/456/homologation/decision',
        method: 'put',
      });
    });

    it("renvoie une erreur si la date d'homologation est invalide", async () => {
      const { status } = await testeur.put(
        '/api/service/456/homologation/decision',
        {
          dateHomologation: 'dateInvalide',
          dureeValidite: 'unAn',
        }
      );
      expect(status).toBe(400);
    });

    it('renvoie une erreur si la durée de validité est invalide', async () => {
      const { status } = await testeur.put(
        '/api/service/456/homologation/decision',
        {
          dateHomologation: new Date(),
          dureeValidite: 'dureeInconnue',
        }
      );
      expect(status).toBe(400);
    });

    it('renvoie une erreur si le refus est invalide', async () => {
      const { status } = await testeur.put(
        '/api/service/456/homologation/decision',
        {
          dateHomologation: new Date(),
          refusee: 'refuseeInvalide',
        }
      );
      expect(status).toBe(400);
    });

    it("utilise le dépôt pour enregistrer la décision d'homologation", async () => {
      let donneesRecues;

      testeur.depotDonnees().enregistreDossier = async (
        idHomologation: UUID,
        dossier: Dossier
      ) => {
        donneesRecues = { idHomologation, decision: dossier.decision };
      };

      await testeur.put('/api/service/456/homologation/decision', {
        dateHomologation: '2023-01-01',
        dureeValidite: 'unAn',
      });

      expect(donneesRecues!.idHomologation).toEqual('456');
      expect(donneesRecues!.decision.dureeValidite).toEqual('unAn');
      expect(donneesRecues!.decision.dateHomologation).toEqual('2023-01-01');
    });

    it('utilise le dépôt pour enregistrer la décision refusée', async () => {
      let donneesRecues;

      testeur.depotDonnees().enregistreDossier = async (
        idHomologation: UUID,
        dossier: Dossier
      ) => {
        donneesRecues = { idHomologation, decision: dossier.decision };
      };

      await testeur.put('/api/service/456/homologation/decision', {
        dateHomologation: '2023-01-01',
        refusee: true,
      });

      expect(donneesRecues!.idHomologation).toEqual('456');
      expect(donneesRecues!.decision.dureeValidite).toBeUndefined();
      expect(donneesRecues!.decision.dateHomologation).toEqual('2023-01-01');
      expect(donneesRecues!.decision.refusee).toBe(true);
    });
  });

  describe('quand requête PUT sur `/api/service/:id/homologation/telechargement', () => {
    beforeEach(() => {
      const serviceAvecDossier = new Service(
        donneesServiceDeTest({
          id: '456',
          descriptionService: { nomService: 'un service' },
          dossiers: [{ id: '999' }],
        })
      );
      testeur
        .middleware()
        // @ts-expect-error La méthode `reinitialise` devrait prendre des paramètres optionnels
        .reinitialise({ serviceARenvoyer: serviceAvecDossier });
      testeur.depotDonnees().enregistreDossier = () => Promise.resolve();
      testeur
        .referentiel()
        .recharge({ documentsHomologation: { decision: {} } });
    });

    it('recherche le service correspondant', async () => {
      await testeur
        .middleware()
        .verifieRechercheService(
          [{ niveau: ECRITURE, rubrique: HOMOLOGUER }],
          testeur.app(),
          {
            url: '/api/service/456/homologation/telechargement',
            method: 'put',
          }
        );
    });

    it('recherche le dossier courant correspondant', async () => {
      await testeur.middleware().verifieRechercheDossierCourant(testeur.app(), {
        url: '/api/service/456/homologation/telechargement',
        method: 'put',
      });
    });

    it('utilise le dépôt pour enregistrer la date du téléchargement', async () => {
      let depotAppele = false;
      const maintenant = new Date('2023-02-21');

      testeur.adaptateurHorloge().maintenant = () => maintenant;

      testeur.depotDonnees().enregistreDossier = async (
        idHomologation: UUID,
        dossier: Dossier
      ) => {
        depotAppele = true;
        expect(idHomologation).toEqual('456');
        expect(dossier.dateTelechargement.date).toEqual(maintenant);
      };

      await testeur.put('/api/service/456/homologation/telechargement');
      expect(depotAppele).toBe(true);
    });
  });

  describe('quand requête PUT sur /api/service/:id/homologation/avis', () => {
    const unePayloadValideSauf = (cleValeur?: Record<string, unknown>) => ({
      avecAvis: true,
      avis: [
        {
          collaborateurs: ['Jean Dujardin'],
          statut: 'favorable',
          dureeValidite: 'sixMois',
          commentaires: 'Un commentaire',
        },
      ],
      ...cleValeur,
    });

    beforeEach(() => {
      const serviceAvecDossier = unServiceV2()
        .avecId('456')
        .avecNomService('un service')
        .avecDossiers([unDossier(creeReferentielV2()).donnees])
        .construis();
      testeur
        .middleware()
        // @ts-expect-error La méthode `reinitialise` devrait prendre des paramètres optionnels
        .reinitialise({ serviceARenvoyer: serviceAvecDossier });
      testeur.depotDonnees().enregistreDossier = () => Promise.resolve();
    });

    it('recherche le service correspondant', async () => {
      await testeur
        .middleware()
        .verifieRechercheService(
          [{ niveau: ECRITURE, rubrique: HOMOLOGUER }],
          testeur.app(),
          {
            url: '/api/service/456/homologation/avis',
            method: 'put',
          }
        );
    });

    it('recherche le dossier courant correspondant', async () => {
      await testeur.middleware().verifieRechercheDossierCourant(testeur.app(), {
        url: '/api/service/456/homologation/avis',
        method: 'put',
      });
    });

    it('jette une erreur si `avecAvis` est invalide', async () => {
      const { status } = await testeur.put(
        '/api/service/456/homologation/avis',
        unePayloadValideSauf({ avecAvis: undefined })
      );
      expect(status).toBe(400);
    });

    it('jette une erreur si `avis` est invalide', async () => {
      const { status } = await testeur.put(
        '/api/service/456/homologation/avis',
        unePayloadValideSauf({ avis: undefined })
      );
      expect(status).toBe(400);
    });

    describe('utilise le dépôt pour enregistrer les avis', () => {
      it('quand il y a des avis', async () => {
        let depotAppele = false;
        testeur.depotDonnees().enregistreDossier = (
          idHomologation: UUID,
          dossier: Dossier
        ) => {
          depotAppele = true;
          expect(idHomologation).toEqual('456');
          expect(dossier.avis.avis.length).toEqual(1);
          expect(dossier.avis.avecAvis).toBe(true);
          expect(dossier.avis.avis[0].donneesSerialisees()).toEqual({
            collaborateurs: ['Jean Dupond'],
            statut: 'favorable',
            dureeValidite: 'unAn',
            commentaires: 'Ok',
          });
          return Promise.resolve();
        };

        await testeur.put('/api/service/456/homologation/avis', {
          avis: [
            {
              collaborateurs: ['Jean Dupond'],
              statut: 'favorable',
              dureeValidite: 'unAn',
              commentaires: 'Ok',
            },
          ],
          avecAvis: true,
        });
        expect(depotAppele).toBe(true);
      });

      it("quand il n'y a pas d'avis", async () => {
        let depotAppele = false;
        testeur.depotDonnees().enregistreDossier = (
          idHomologation: UUID,
          dossier: Dossier
        ) => {
          depotAppele = true;
          expect(idHomologation).toEqual('456');
          expect(dossier.avis.avis.length).toEqual(0);
          expect(dossier.avis.avecAvis).toBe(false);
          return Promise.resolve();
        };

        await testeur.put('/api/service/456/homologation/avis', {
          avis: [],
          avecAvis: false,
        });
        expect(depotAppele).toBe(true);
      });
    });
  });

  describe('quand requête PUT sur /api/service/:id/homologation/documents', () => {
    beforeEach(() => {
      const serviceAvecDossier = new Service(
        donneesServiceDeTest({
          id: '456',
          descriptionService: { nomService: 'un service' },
          dossiers: [{ id: '999' }],
        }),
        testeur.referentiel()
      );
      testeur
        .middleware()
        // @ts-expect-error La méthode `reinitialise` devrait prendre des paramètres optionnels
        .reinitialise({ serviceARenvoyer: serviceAvecDossier });
      testeur.depotDonnees().enregistreDossier = () => Promise.resolve();
    });

    it('recherche le service correspondant', async () => {
      await testeur
        .middleware()
        .verifieRechercheService(
          [{ niveau: ECRITURE, rubrique: HOMOLOGUER }],
          testeur.app(),
          {
            url: '/api/service/456/homologation/documents',
            method: 'put',
          }
        );
    });

    it('recherche le dossier courant correspondant', async () => {
      await testeur.middleware().verifieRechercheDossierCourant(testeur.app(), {
        url: '/api/service/456/homologation/documents',
        method: 'put',
      });
    });

    it("renvoie une 400 si aucun document n'est envoyé", async () => {
      const { status } = await testeur.put(
        '/api/service/456/homologation/documents',
        { avecDocuments: true, documents: undefined }
      );
      expect(status).toBe(400);
    });

    it("renvoie une 400 si 'avecDocuments' n'est pas envoyé", async () => {
      const { status } = await testeur.put(
        '/api/service/456/homologation/documents',
        { documents: [], avecDocuments: undefined }
      );
      expect(status).toBe(400);
    });

    describe('utilise le dépôt pour enregistrer les documents', () => {
      it('quand il y a des documents', async () => {
        let depotAppele = false;
        testeur.depotDonnees().enregistreDossier = (
          idHomologation: UUID,
          dossier: Dossier
        ) => {
          depotAppele = true;
          expect(idHomologation).toEqual('456');
          expect(dossier.documents.documents.length).toEqual(1);
          expect(dossier.documents.avecDocuments).toBe(true);
          expect(dossier.documents.documents[0]).toEqual('unDocument');
          return Promise.resolve();
        };

        await testeur.put('/api/service/456/homologation/documents', {
          documents: ['unDocument'],
          avecDocuments: true,
        });
        expect(depotAppele).toBe(true);
      });

      it("quand il n'y a pas de document", async () => {
        let depotAppele = false;
        testeur.depotDonnees().enregistreDossier = (
          idHomologation: UUID,
          dossier: Dossier
        ) => {
          depotAppele = true;
          expect(idHomologation).toEqual('456');
          expect(dossier.documents.documents.length).toEqual(0);
          expect(dossier.documents.avecDocuments).toBe(false);
          return Promise.resolve();
        };

        await testeur.put('/api/service/456/homologation/documents', {
          documents: [],
          avecDocuments: false,
        });
        expect(depotAppele).toBe(true);
      });
    });
  });

  describe('quand requête POST sur /api/service/:id/homologation/finalise', () => {
    beforeEach(() => {
      testeur.referentiel().recharge({
        echeancesRenouvellement: { unAn: {} },
        statutsAvisDossierHomologation: { favorable: {} },
      });
      const serviceAvecDossier = new Service(
        donneesServiceDeTest({
          id: '456',
          descriptionService: { nomService: 'un service' },
          dossiers: [
            unDossier(creeReferentielV2()).quiEstComplet().quiEstNonFinalise()
              .donnees,
          ],
        }),
        testeur.referentiel()
      );
      testeur.middleware().reinitialise({
        idUtilisateur: unUUID('U'),
        serviceARenvoyer: serviceAvecDossier,
      });
      testeur.depotDonnees().finaliseDossierCourant = () => Promise.resolve();
    });

    it('recherche le service correspondant', async () => {
      await testeur
        .middleware()
        .verifieRechercheService(
          [{ niveau: ECRITURE, rubrique: HOMOLOGUER }],
          testeur.app(),
          {
            url: '/api/service/456/homologation/finalise',
            method: 'post',
          }
        );
    });

    it("utilise le dépôt pour finaliser l'homologation", async () => {
      let servicePasse: Service;
      let acteurPasse: Utilisateur;
      testeur.depotDonnees().utilisateur = async () =>
        unUtilisateur().avecId(unUUID('U')).construis();
      testeur.depotDonnees().finaliseDossierCourant = async (
        service: Service,
        acteur: Utilisateur
      ) => {
        servicePasse = service;
        acteurPasse = acteur;
      };

      await testeur.post('/api/service/456/homologation/finalise');

      expect(servicePasse!.id).toEqual('456');
      expect(acteurPasse!.id).toBe(unUUID('U'));
    });
  });

  describe('quand requête DELETE sur `/api/service/:id/homologation/dossierCourant`', () => {
    beforeEach(() => {
      // @ts-expect-error La méthode `reinitialise` devrait prendre des paramètres optionnels
      testeur.middleware().reinitialise({
        autorisationACharger: Autorisation.NouvelleAutorisationProprietaire({
          id: unUUIDRandom(),
          idUtilisateur: unUUIDRandom(),
          idService: unUUIDRandom(),
        }),
      });
    });

    it('utilise le middleware de recherche du service', async () => {
      await testeur
        .middleware()
        .verifieRechercheService(
          [{ niveau: ECRITURE, rubrique: HOMOLOGUER }],
          testeur.app(),
          {
            method: 'delete',
            url: '/api/service/123/homologation/dossierCourant',
          }
        );
    });

    it("retourne une erreur HTTP 422 si le service n'a pas de dossier courant", async () => {
      const service = unService().construis();
      // @ts-expect-error La méthode `reinitialise` devrait prendre des paramètres optionnels
      testeur.middleware().reinitialise({ serviceARenvoyer: service });

      await testeur.verifieRequeteGenereErreurHTTP(
        422,
        'Les dossiers ne comportent pas de dossier courant',
        {
          method: 'delete',
          url: '/api/service/123/homologation/dossierCourant',
        }
      );
    });

    it('demande au dépôt de mettre à jour le service', async () => {
      const referentiel = Referentiel.creeReferentiel({
        // @ts-expect-error On construit un objet partiel
        echeancesRenouvellement: { unAn: {} },
        // @ts-expect-error On construit un objet partiel
        statutsAvisDossierHomologation: { favorable: {} },
      });
      const service = unService(referentiel)
        .avecId('123')
        .avecDossiers([
          unDossier(referentiel).quiEstComplet().quiEstNonFinalise().donnees,
        ])
        .construis();
      let serviceMisAJour: Service;

      // @ts-expect-error La méthode `reinitialise` devrait prendre des paramètres optionnels
      testeur.middleware().reinitialise({ serviceARenvoyer: service });
      testeur.depotDonnees().metsAJourService = async (s: Service) => {
        serviceMisAJour = s;
      };

      await testeur.delete('/api/service/123/homologation/dossierCourant');

      expect(serviceMisAJour!.id).toBe('123');
    });
  });
});
