import request from 'supertest';
import { creeServeurApiPublique } from '../../../src/apiPublique/mssApiPublique.js';
import { depotVide } from '../../depots/depotVide.js';
import {
  unService,
  unServiceV2,
} from '../../constructeurs/constructeurService.js';
import { unUtilisateur } from '../../constructeurs/constructeurUtilisateur.js';
import { uneAutorisation } from '../../constructeurs/constructeurAutorisation.js';
import { uneDescriptionV2Valide } from '../../constructeurs/constructeurDescriptionServiceV2.ts';
import { unUUID, unUUIDRandom } from '../../constructeurs/UUID.ts';
import { schemaReponseServices } from '../../../src/apiPublique/schemas/services.schema.ts';
import { schemaReponseIndiceCyber } from '../../../src/apiPublique/schemas/indiceCyber.schema.ts';
import { schemaReponseMesures } from '../../../src/apiPublique/schemas/mesures.schema.ts';
import { schemaReponseHomologation } from '../../../src/apiPublique/schemas/homologation.schema.ts';
import { schemaReponseContributeurs } from '../../../src/apiPublique/schemas/contributeurs.schema.ts';
import { schemaReponseRisques } from '../../../src/apiPublique/schemas/risques.schema.ts';
import Risques from '../../../src/modeles/risques.ts';
import { RisquesV2 } from '../../../src/moteurRisques/v2/risquesV2.ts';
import { RisqueV2 } from '../../../src/moteurRisques/v2/risqueV2.ts';
import { RisqueSpecifiqueV2 } from '../../../src/moteurRisques/v2/risqueSpecifiqueV2.ts';
import Mesures from '../../../src/modeles/mesures.js';
import { creeReferentiel } from '../../../src/referentiel.ts';
import {
  Permissions,
  Rubriques,
  tousDroitsEnLecture,
} from '../../../src/modeles/autorisations/gestionDroits.ts';
import { DepotDonnees } from '../../../src/depotDonnees.interface.ts';
import { UUID } from '../../../src/typesBasiques.ts';
import { AdaptateurGestionErreur } from '../../../src/adaptateurs/adaptateurGestionErreur.interface.ts';
import { donneesReferentielDeTest } from '../../constructeurs/referentielDeTest.ts';
import { mesuresPersonnaliseesDeTest } from '../../constructeurs/mesuresDeTest.ts';

const { LECTURE, INVISIBLE } = Permissions;
const { DECRIRE, SECURISER, HOMOLOGUER, RISQUES } = Rubriques;

describe("Les routes d'API publique `/v1`", () => {
  let depotDonnees: DepotDonnees;
  let enTeteAuthorization: string;

  beforeEach(async () => {
    depotDonnees = await depotVide();
    const { valeurEnClair } = await depotDonnees.nouvelleCle(unUUID('U'), 30);
    enTeteAuthorization = `Bearer ${valeurEnClair}`;
  });

  const uneApp = () =>
    creeServeurApiPublique({
      depotDonnees,
      urlBaseMss: 'https://mss.example.org',
      urlBaseApi: 'https://api.example.org',
      adaptateurGestionErreur: {
        logueErreur: () => {},
      } as unknown as AdaptateurGestionErreur,
      adaptateurAuditApiPublique: { trace: async () => {} },
    }).app;

  const unServiceDeLyon = () =>
    unServiceV2()
      .avecId(unUUID('S'))
      .avecNomService("Téléservice de demande d'aide")
      .avecOrganisationResponsable({
        nom: 'Ville de Lyon',
        siret: '21690123400015',
        departement: '69',
      })
      .avecNContributeurs(4)
      .construis();

  describe('sur GET /v1/services', () => {
    it("exige une clé d'API", async () => {
      const reponse = await request(uneApp()).get('/v1/services');

      expect(reponse.status).toBe(401);
    });

    it("renvoie les services de l'utilisateur à qui appartient la clé", async () => {
      depotDonnees.services = async () => [unServiceDeLyon()];
      depotDonnees.autorisations = async () => [
        uneAutorisation()
          .deContributeur(unUUID('U'), unUUID('S'))
          .avecDroits({ [DECRIRE]: LECTURE })
          .construis(),
      ];

      const reponse = await request(uneApp())
        .get('/v1/services')
        .set('Authorization', enTeteAuthorization);

      expect(reponse.status).toBe(200);
      expect(reponse.body).toEqual({
        donnees: [
          {
            id: unUUID('S'),
            nom: "Téléservice de demande d'aide",
            organisationResponsable: {
              nom: 'Ville de Lyon',
              siret: '21690123400015',
            },
            nombreContributeurs: 4,
            besoinsSecurite: 'avances',
          },
        ],
      });
    });

    it('renvoie une réponse conforme au schéma documenté', async () => {
      const idService = unUUIDRandom();
      depotDonnees.services = async () => [
        unServiceV2().avecId(idService).construis(),
      ];
      depotDonnees.autorisations = async () => [
        uneAutorisation()
          .deContributeur(unUUID('U'), idService)
          .avecDroits({ [DECRIRE]: LECTURE })
          .construis(),
      ];

      const reponse = await request(uneApp())
        .get('/v1/services')
        .set('Authorization', enTeteAuthorization);

      expect(schemaReponseServices.safeParse(reponse.body).success).toBe(true);
    });

    it("renvoie `null` pour le nom et le SIRET de l'organisation quand ils ne sont pas renseignés", async () => {
      depotDonnees.services = async () => [
        unServiceV2()
          .avecId(unUUID('S'))
          .avecOrganisationResponsable({})
          .construis(),
      ];
      depotDonnees.autorisations = async () => [
        uneAutorisation().deContributeur(unUUID('U'), unUUID('S')).construis(),
      ];

      const reponse = await request(uneApp())
        .get('/v1/services')
        .set('Authorization', enTeteAuthorization);

      expect(reponse.body.donnees[0].organisationResponsable).toEqual({
        nom: null,
        siret: null,
      });
    });

    it.each([
      { niveauSecurite: 'niveau1', besoinsSecurite: 'basiques' },
      { niveauSecurite: 'niveau2', besoinsSecurite: 'moderes' },
      { niveauSecurite: 'niveau3', besoinsSecurite: 'avances' },
    ] as const)(
      'renvoie les besoins de sécurité `$besoinsSecurite` pour un service de niveau `$niveauSecurite`',
      async ({ niveauSecurite, besoinsSecurite }) => {
        depotDonnees.services = async () => [
          unServiceV2()
            .avecId(unUUID('S'))
            .avecDescription(
              uneDescriptionV2Valide()
                .avecNiveauSecurite(niveauSecurite)
                .donneesDescription()
            )
            .construis(),
        ];
        depotDonnees.autorisations = async () => [
          uneAutorisation()
            .deContributeur(unUUID('U'), unUUID('S'))
            .avecDroits({ [DECRIRE]: LECTURE })
            .construis(),
        ];

        const reponse = await request(uneApp())
          .get('/v1/services')
          .set('Authorization', enTeteAuthorization);

        expect(reponse.body.donnees[0].besoinsSecurite).toBe(besoinsSecurite);
      }
    );

    it("n'expose pas les besoins de sécurité sans le droit de lire la description du service", async () => {
      depotDonnees.services = async () => [unServiceDeLyon()];
      depotDonnees.autorisations = async () => [
        uneAutorisation()
          .deContributeur(unUUID('U'), unUUID('S'))
          .avecDroits({ [DECRIRE]: INVISIBLE })
          .construis(),
      ];

      const reponse = await request(uneApp())
        .get('/v1/services')
        .set('Authorization', enTeteAuthorization);

      expect(reponse.body.donnees[0]).not.toHaveProperty('besoinsSecurite');
    });
  });

  describe("sur les routes d'un service", () => {
    const routesDUnService = [
      { route: 'indice-cyber', rubriqueRequise: SECURISER },
      { route: 'mesures', rubriqueRequise: SECURISER },
      { route: 'homologation', rubriqueRequise: HOMOLOGUER },
      { route: 'risques', rubriqueRequise: RISQUES },
    ];

    let idService: UUID;

    beforeEach(() => {
      idService = unUUIDRandom();
      depotDonnees.service = async () =>
        unServiceV2().avecId(idService).construis();
      depotDonnees.autorisationPour = async () =>
        uneAutorisation()
          .deContributeur(unUUID('U'), idService)
          .avecTousDroitsEcriture()
          .construis();
    });

    describe.each([...routesDUnService, { route: 'contributeurs' }])(
      'sur GET /v1/services/:id/$route',
      ({ route }) => {
        it("exige une clé d'API", async () => {
          const reponse = await request(uneApp()).get(
            `/v1/services/${idService}/${route}`
          );

          expect(reponse.status).toBe(401);
        });

        it("renvoie une erreur 404 si l'utilisateur n'a pas accès au service", async () => {
          depotDonnees.autorisationPour = async () => undefined;

          const reponse = await request(uneApp())
            .get(`/v1/services/${idService}/${route}`)
            .set('Authorization', enTeteAuthorization);

          expect(reponse.status).toBe(404);
          expect(reponse.body).toEqual({ erreur: 'RESSOURCE_INEXISTANTE' });
        });
      }
    );

    describe.each(routesDUnService)(
      'sur GET /v1/services/:id/$route',
      ({ route, rubriqueRequise }) => {
        it(`renvoie une erreur 403 sans le droit de lire la rubrique ${rubriqueRequise}`, async () => {
          depotDonnees.autorisationPour = async () =>
            uneAutorisation()
              .deContributeur(unUUID('U'), idService)
              .avecDroits({
                ...tousDroitsEnLecture(),
                [rubriqueRequise]: INVISIBLE,
              })
              .construis();

          const reponse = await request(uneApp())
            .get(`/v1/services/${idService}/${route}`)
            .set('Authorization', enTeteAuthorization);

          expect(reponse.status).toBe(403);
          expect(reponse.body).toEqual({ erreur: 'DROITS_INSUFFISANTS' });
        });
      }
    );

    describe('sur GET /v1/services/:id/indice-cyber', () => {
      beforeEach(() => {
        const service = unServiceV2().avecId(idService).construis();
        service.indiceCyber = () => ({
          total: 3.4444,
          gouvernance: 4.16,
          protection: 3.1,
          defense: 2.849,
          resilience: 3.6,
        });
        depotDonnees.service = async () => service;
      });

      it("renvoie l'indice cyber du service, arrondi à une décimale", async () => {
        const reponse = await request(uneApp())
          .get(`/v1/services/${idService}/indice-cyber`)
          .set('Authorization', enTeteAuthorization);

        expect(reponse.status).toBe(200);
        expect(reponse.body).toEqual({
          noteMax: 5,
          total: 3.4,
          parCategorie: {
            gouvernance: 4.2,
            protection: 3.1,
            defense: 2.8,
            resilience: 3.6,
          },
        });
      });

      it('renvoie une réponse conforme au schéma documenté', async () => {
        const reponse = await request(uneApp())
          .get(`/v1/services/${idService}/indice-cyber`)
          .set('Authorization', enTeteAuthorization);

        expect(schemaReponseIndiceCyber.safeParse(reponse.body).success).toBe(
          true
        );
      });
    });

    describe('sur GET /v1/services/:id/mesures', () => {
      const idMesureSpecifique = unUUIDRandom();

      const desMesures = () => {
        const referentiel = creeReferentiel(
          donneesReferentielDeTest({
            mesures: {
              deconnexionAutomatique: {
                description: 'Mettre en place une déconnexion automatique',
                categorie: 'protection',
                indispensable: true,
              },
              revueDesDroits: {
                description: 'Revoir les droits des utilisateurs',
                categorie: 'gouvernance',
              },
            },
            categoriesMesures: {
              gouvernance: 'Gouvernance',
              protection: 'Protection',
            },
          })
        );
        const mesuresPersonnalisees = {
          deconnexionAutomatique: {
            description: 'Mettre en place une déconnexion automatique',
            categorie: 'protection',
            indispensable: true,
          },
          revueDesDroits: {
            description: 'Revoir les droits des utilisateurs',
            categorie: 'gouvernance',
            indispensable: false,
          },
        };
        return new Mesures(
          {
            mesuresGenerales: [
              {
                id: 'deconnexionAutomatique',
                statut: 'enCours',
                echeance: '12/31/2026',
                modalites: 'Délai porté à 30 minutes',
              },
            ],
            mesuresSpecifiques: [
              {
                id: idMesureSpecifique,
                description: 'Revue trimestrielle des comptes à privilèges',
                categorie: 'gouvernance',
                statut: 'fait',
              },
            ],
          },
          referentiel,
          mesuresPersonnaliseesDeTest(mesuresPersonnalisees)
        );
      };

      it("renvoie les mesures du référentiel puis celles ajoutées par l'équipe", async () => {
        depotDonnees.service = async () =>
          unServiceV2().avecId(idService).avecMesures(desMesures()).construis();

        const reponse = await request(uneApp())
          .get(`/v1/services/${idService}/mesures`)
          .set('Authorization', enTeteAuthorization);

        expect(reponse.status).toBe(200);
        expect(reponse.body.donnees).toEqual([
          {
            id: 'deconnexionAutomatique',
            origine: 'referentielV2',
            intitule: 'Mettre en place une déconnexion automatique',
            categorie: 'protection',
            indispensable: true,
            statut: 'enCours',
            echeance: '2026-12-31',
            modalites: 'Délai porté à 30 minutes',
          },
          {
            id: 'revueDesDroits',
            origine: 'referentielV2',
            intitule: 'Revoir les droits des utilisateurs',
            categorie: 'gouvernance',
            indispensable: false,
            statut: null,
            echeance: null,
            modalites: null,
          },
          {
            id: idMesureSpecifique,
            origine: 'utilisateur',
            intitule: 'Revue trimestrielle des comptes à privilèges',
            categorie: 'gouvernance',
            indispensable: false,
            statut: 'fait',
            echeance: null,
            modalites: null,
          },
        ]);
      });

      it("indique qu'une mesure provient du référentiel V1 pour un service V1", async () => {
        depotDonnees.service = async () =>
          unService().avecId(idService).avecMesures(desMesures()).construis();

        const reponse = await request(uneApp())
          .get(`/v1/services/${idService}/mesures`)
          .set('Authorization', enTeteAuthorization);

        expect(
          reponse.body.donnees.map(
            ({ origine }: { origine: string }) => origine
          )
        ).toEqual(['referentielV1', 'referentielV1', 'utilisateur']);
      });

      it('renvoie une synthèse du nombre de mesures par statut', async () => {
        depotDonnees.service = async () =>
          unServiceV2().avecId(idService).avecMesures(desMesures()).construis();

        const reponse = await request(uneApp())
          .get(`/v1/services/${idService}/mesures`)
          .set('Authorization', enTeteAuthorization);

        expect(reponse.body.synthese).toEqual({
          fait: 1,
          enCours: 1,
          nonFait: 0,
          aLancer: 0,
          nonRenseigne: 1,
        });
      });

      it('renvoie une réponse conforme au schéma documenté', async () => {
        depotDonnees.service = async () =>
          unServiceV2().avecId(idService).avecMesures(desMesures()).construis();

        const reponse = await request(uneApp())
          .get(`/v1/services/${idService}/mesures`)
          .set('Authorization', enTeteAuthorization);

        expect(schemaReponseMesures.safeParse(reponse.body).success).toBe(true);
      });
    });

    describe('sur GET /v1/services/:id/homologation', () => {
      const unDossierFinalise = (
        dateHomologation: string,
        { archive = false } = {}
      ) => ({
        id: unUUIDRandom(),
        finalise: true,
        archive,
        decision: { dateHomologation, dureeValidite: 'unAn' },
      });

      const unDossierNonFinalise = () => ({
        id: unUUIDRandom(),
        decision: { dateHomologation: '2026-09-01', dureeValidite: 'unAn' },
      });

      const leServiceADesDossiers = (dossiers: object[]) => {
        depotDonnees.service = async () =>
          unServiceV2().avecId(idService).avecDossiers(dossiers).construis();
      };

      const recupereHomologation = () =>
        request(uneApp())
          .get(`/v1/services/${idService}/homologation`)
          .set('Authorization', enTeteAuthorization);

      beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date('2026-09-23T10:00:00Z'));
      });

      afterEach(() => {
        vi.useRealTimers();
      });

      it("renvoie l'homologation active du service", async () => {
        leServiceADesDossiers([
          unDossierFinalise('2025-02-03', { archive: true }),
          unDossierFinalise('2026-03-12'),
          unDossierNonFinalise(),
        ]);

        const reponse = await recupereHomologation();

        expect(reponse.status).toBe(200);
        expect(reponse.body).toEqual({
          enCours: {
            statut: 'activee',
            dateDecision: '2026-03-12',
            dureeValidite: 'unAn',
            dateEcheance: '2027-03-12',
          },
        });
      });

      it("renvoie le statut calculé à la date de l'appel", async () => {
        leServiceADesDossiers([unDossierFinalise('2025-02-03')]);

        const reponse = await recupereHomologation();

        expect(reponse.body.enCours.statut).toBe('expiree');
      });

      it("renvoie `null` quand le service n'a pas d'homologation active", async () => {
        leServiceADesDossiers([
          unDossierFinalise('2025-02-03', { archive: true }),
          unDossierNonFinalise(),
        ]);

        const reponse = await recupereHomologation();

        expect(reponse.body).toEqual({ enCours: null });
      });

      it('renvoie une réponse conforme au schéma documenté', async () => {
        leServiceADesDossiers([unDossierFinalise('2026-03-12')]);

        const reponse = await recupereHomologation();

        expect(schemaReponseHomologation.safeParse(reponse.body).success).toBe(
          true
        );
      });
    });

    describe('sur GET /v1/services/:id/risques', () => {
      const idRisqueSpecifique = unUUIDRandom();

      const recupereRisques = () =>
        request(uneApp())
          .get(`/v1/services/${idService}/risques`)
          .set('Authorization', enTeteAuthorization);

      describe("pour un service qui suit l'ancien référentiel de risques", () => {
        const referentiel = creeReferentiel(
          donneesReferentielDeTest({
            risques: {
              indisponibiliteService: {
                description: 'Indisponibilité du service',
                categories: ['disponibilite'],
              },
              fuiteDonnees: {
                description: 'Fuite de données',
                categories: ['confidentialite'],
              },
              risqueDesactive: {
                description: 'Risque désactivé',
                categories: ['integrite'],
              },
            },
            niveauxGravite: { grave: { position: 3 } },
            vraisemblancesRisques: { vraisemblable: { position: 2 } },
          })
        );

        beforeEach(() => {
          const risques = new Risques(
            {
              risquesGeneraux: [
                {
                  id: 'indisponibiliteService',
                  niveauGravite: 'grave',
                  niveauVraisemblance: 'vraisemblable',
                  commentaire: 'Pas de bascule automatique',
                },
                // @ts-expect-error un risque désactivé n'est pas évalué
                { id: 'risqueDesactive', desactive: true },
              ],
              risquesSpecifiques: [
                // @ts-expect-error un risque spécifique peut être partiellement évalué
                {
                  id: idRisqueSpecifique,
                  intitule: 'Départ du seul administrateur système',
                  identifiantNumerique: 'RS1',
                  categories: [],
                  niveauGravite: 'grave',
                },
              ],
            },
            referentiel
          );
          depotDonnees.service = async () =>
            unService(referentiel)
              .avecId(idService)
              .avecRisques(risques)
              .construis();
        });

        it("renvoie tous les risques actifs du référentiel, puis ceux ajoutés par l'équipe", async () => {
          const reponse = await recupereRisques();

          expect(reponse.status).toBe(200);
          expect(reponse.body).toEqual({
            donnees: [
              {
                id: 'indisponibiliteService',
                origine: 'referentielV1',
                intitule: 'Indisponibilité du service',
                categories: ['disponibilite'],
                niveauGravite: 'grave',
                niveauVraisemblance: 'vraisemblable',
                commentaire: 'Pas de bascule automatique',
              },
              {
                id: 'fuiteDonnees',
                origine: 'referentielV1',
                intitule: 'Fuite de données',
                categories: ['confidentialite'],
                niveauGravite: null,
                niveauVraisemblance: null,
                commentaire: null,
              },
              {
                id: idRisqueSpecifique,
                origine: 'utilisateur',
                intitule: 'Départ du seul administrateur système',
                categories: [],
                niveauGravite: 'grave',
                niveauVraisemblance: null,
                commentaire: null,
              },
            ],
          });
        });

        it('renvoie une réponse conforme au schéma documenté', async () => {
          const reponse = await recupereRisques();

          expect(schemaReponseRisques.safeParse(reponse.body).success).toBe(
            true
          );
        });
      });

      describe('pour un service qui suit le nouveau référentiel de risques', () => {
        const unRisqueV2 = () =>
          new RisqueV2('V1', { OV2: 2 }, 3, [], {
            commentaire: 'Postes non chiffrés',
          });

        beforeEach(() => {
          const service = unServiceV2().avecId(idService).construis();
          Object.assign(service, {
            risquesV2: new RisquesV2({
              risques: [
                unRisqueV2(),
                new RisqueV2('V2', { OV1: 4 }, 4, [], { desactive: true }),
              ],
              risquesBruts: [],
              risquesCibles: [],
              risquesSpecifiques: [
                new RisqueSpecifiqueV2({
                  id: idRisqueSpecifique,
                  identifiantNumerique: 'RS1',
                  intitule: 'Départ du seul administrateur système',
                  categories: ['disponibilite'],
                  risqueBrut: { gravite: 4, vraisemblance: 4 },
                  gravite: 1,
                  vraisemblance: 1,
                }),
              ],
            }),
          });
          depotDonnees.service = async () => service;
        });

        it('renvoie les risques V2', async () => {
          const reponse = await recupereRisques();

          expect(reponse.status).toBe(200);
          expect(reponse.body).toEqual({
            donnees: [
              {
                id: 'R1',
                origine: 'referentielV2',
                intitule: unRisqueV2().intitule,
                categories: ['confidentialite', 'integrite'],
                niveauGravite: 'significatif',
                niveauVraisemblance: 'tresVraisemblable',
                commentaire: 'Postes non chiffrés',
              },
              {
                id: idRisqueSpecifique,
                origine: 'utilisateur',
                intitule: 'Départ du seul administrateur système',
                categories: ['disponibilite'],
                niveauGravite: 'minime',
                niveauVraisemblance: 'peuVraisemblable',
                commentaire: null,
              },
            ],
          });
        });

        it('renvoie une réponse conforme au schéma documenté', async () => {
          const reponse = await recupereRisques();

          expect(schemaReponseRisques.safeParse(reponse.body).success).toBe(
            true
          );
        });
      });
    });

    describe('sur GET /v1/services/:id/contributeurs', () => {
      const idProprietaire = unUUIDRandom();
      const idAdmin = unUUIDRandom();

      const recupereContributeurs = () =>
        request(uneApp())
          .get(`/v1/services/${idService}/contributeurs`)
          .set('Authorization', enTeteAuthorization);

      beforeEach(() => {
        const service = unServiceV2()
          .avecId(idService)
          .ajouteUnContributeur({
            ...unUtilisateur()
              .avecId(idProprietaire)
              .quiSAppelle('Jean Valjean')
              .avecEmail('jean.valjean@example.com')
              .avecPostes(['RSSI']).donnees,
            estProprietaire: true,
            estAdmin: null,
          })
          .ajouteUnContributeur({
            ...unUtilisateur()
              .avecId(idAdmin)
              .quiSAppelle('Jeanine Valjean')
              .avecEmail('jeanine.valjean@example.com')
              .avecPostes([]).donnees,
            estProprietaire: false,
            estAdmin: true,
          })
          .construis();
        depotDonnees.service = async () => service;
      });

      it('renvoie les contributeurs du service', async () => {
        const reponse = await recupereContributeurs();

        expect(reponse.status).toBe(200);
        expect(reponse.body).toEqual({
          donnees: [
            {
              id: idProprietaire,
              prenomNom: 'Jean Valjean',
              poste: 'RSSI',
              estProprietaire: true,
              estAdmin: false,
            },
            {
              id: idAdmin,
              prenomNom: 'Jeanine Valjean',
              poste: null,
              estProprietaire: false,
              estAdmin: true,
            },
          ],
        });
      });

      it("n'exige aucun droit particulier sur le service", async () => {
        depotDonnees.autorisationPour = async () =>
          uneAutorisation()
            .deContributeur(unUUID('U'), idService)
            .avecDroits({})
            .construis();

        const reponse = await recupereContributeurs();

        expect(reponse.status).toBe(200);
      });

      it("renvoie l'email des contributeurs au propriétaire du service", async () => {
        depotDonnees.autorisationPour = async () =>
          uneAutorisation().deProprietaire(unUUID('U'), idService).construis();

        const reponse = await recupereContributeurs();

        expect(
          reponse.body.donnees.map((c: { email?: string }) => c.email)
        ).toEqual(['jean.valjean@example.com', 'jeanine.valjean@example.com']);
      });

      it("ne renvoie pas l'email des contributeurs à un non-propriétaire", async () => {
        const reponse = await recupereContributeurs();

        reponse.body.donnees.forEach((contributeur: object) =>
          expect(contributeur).not.toHaveProperty('email')
        );
      });

      it("ne renvoie pas l'email à la place du nom si celui-ci n'est pas renseigné", async () => {
        const service = unServiceV2()
          .avecId(idService)
          .ajouteUnContributeur({
            ...unUtilisateur().avecEmail('jean.valjean@example.com').donnees,
            prenom: undefined,
            nom: undefined,
          })
          .construis();
        depotDonnees.service = async () => service;

        const reponse = await recupereContributeurs();

        expect(reponse.body.donnees[0].prenomNom).toBe(null);
      });

      it('renvoie une réponse conforme au schéma documenté', async () => {
        depotDonnees.autorisationPour = async () =>
          uneAutorisation().deProprietaire(unUUID('U'), idService).construis();

        const reponse = await recupereContributeurs();

        expect(schemaReponseContributeurs.safeParse(reponse.body).success).toBe(
          true
        );
      });
    });
  });
});
