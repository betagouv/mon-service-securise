import supertest from 'supertest';
import testeurMSS from '../testeurMSS.js';
import {
  Permissions,
  Rubriques,
} from '../../../src/modeles/autorisations/gestionDroits.js';
import {
  unService,
  unServiceV2,
} from '../../constructeurs/constructeurService.js';
import { VersionService } from '../../../src/modeles/versionService.js';
import {
  verifieNomFichierServi,
  verifieTypeFichierServiEstPPTX,
} from '../../aides/verifieFichierServi.js';
import { DonneesSupportCommissionHomologation } from '../../../src/adaptateurs/adaptateurPowerpoint.interface.ts';
import { AdaptateurPowerpointAutomizer } from '../../../src/adaptateurs/adaptateurPowerpoint.automizer.js';
import { contenuSlide } from '../../aides/lecturePptx.js';
import { unDossier } from '../../constructeurs/constructeurDossier.js';
import { uneDescriptionV2Valide } from '../../constructeurs/constructeurDescriptionServiceV2.js';
import { creeReferentielV2 } from '../../../src/referentielV2.ts';
import Mesures from '../../../src/modeles/mesures.js';
import { mesuresSpecifiquesDeTest } from '../../constructeurs/mesuresDeTest.ts';

const { LECTURE } = Permissions;
const { HOMOLOGUER } = Rubriques;

describe('Le serveur MSS des routes /api/service/:id/pptx/*', () => {
  const testeur = testeurMSS();

  const recupereFichierBinaire = (url: string) =>
    supertest(testeur.app())
      .get(url)
      .buffer(true)
      .parse((reponse, callback) => {
        const morceaux: Buffer[] = [];
        reponse.on('data', (morceau: Buffer) => morceaux.push(morceau));
        reponse.on('end', () => callback(null, Buffer.concat(morceaux)));
      });

  beforeEach(() => testeur.initialise());

  describe('quand requête GET sur `/api/service/:id/pptx/supportCommissionHomologation.pptx`', () => {
    it('recherche le service correspondant', async () => {
      await testeur
        .middleware()
        .verifieRechercheService(
          [{ niveau: LECTURE, rubrique: HOMOLOGUER }],
          testeur.app(),
          '/api/service/456/pptx/supportCommissionHomologation.pptx'
        );
    });

    it('répond 422 si le service est en V1', async () => {
      // @ts-expect-error on ne recharge que le nécessaire
      testeur.middleware().reinitialise({
        serviceARenvoyer: unService()
          .avecVersion(VersionService.v1)
          .construis(),
      });

      const reponse = await testeur.get(
        '/api/service/456/pptx/supportCommissionHomologation.pptx'
      );

      expect(reponse.status).toBe(422);
      expect(reponse.body).toEqual({
        erreur: { code: 'SERVICE_V1_NON_SUPPORTE' },
      });
    });

    it("répond 422 si le service n'a pas de dossier d'homologation en cours", async () => {
      // @ts-expect-error on ne recharge que le nécessaire
      testeur.middleware().reinitialise({
        serviceARenvoyer: unServiceV2().avecId('456').construis(),
      });

      const reponse = await testeur.get(
        '/api/service/456/pptx/supportCommissionHomologation.pptx'
      );

      expect(reponse.status).toBe(422);
      expect(reponse.body).toEqual({
        erreur: { code: 'AUCUN_DOSSIER_COURANT' },
      });
    });

    describe("pour un service V2 avec un dossier d'homologation en cours", () => {
      beforeEach(() => {
        // @ts-expect-error on ne recharge que le nécessaire
        testeur.middleware().reinitialise({
          serviceARenvoyer: unServiceV2()
            .avecId('456')
            .avecDossiers([unDossier(creeReferentielV2()).donnees])
            .construis(),
        });
      });

      it("sert le support généré par l'adaptateur PowerPoint", async () => {
        testeur.adaptateurPowerpoint().genereSupportCommissionHomologation =
          async () => Buffer.from('contenu pptx');

        const reponse = await recupereFichierBinaire(
          '/api/service/456/pptx/supportCommissionHomologation.pptx'
        );

        expect(reponse.status).toBe(200);
        expect(reponse.body.toString()).toBe('contenu pptx');
      });

      it('sert un fichier de type pptx', async () => {
        await verifieTypeFichierServiEstPPTX(
          testeur.app(),
          '/api/service/456/pptx/supportCommissionHomologation.pptx'
        );
      });

      it('sert un fichier dont le nom contient la date du jour en format court', async () => {
        testeur.adaptateurHorloge().maintenant = () => new Date(2026, 10, 9);

        await verifieNomFichierServi(
          testeur.app(),
          '/api/service/456/pptx/supportCommissionHomologation.pptx',
          'MSS_support_commission_homologation_20261109.pptx'
        );
      });

      it("transmet à l'adaptateur la date du jour", async () => {
        const maintenant = new Date(2026, 10, 9);
        testeur.adaptateurHorloge().maintenant = () => maintenant;
        let donneesRecues: DonneesSupportCommissionHomologation | undefined;
        testeur.adaptateurPowerpoint().genereSupportCommissionHomologation =
          async (donnees: DonneesSupportCommissionHomologation) => {
            donneesRecues = donnees;
            return Buffer.from('contenu pptx');
          };

        await testeur.get(
          '/api/service/456/pptx/supportCommissionHomologation.pptx'
        );

        expect(donneesRecues?.dateCreation).toEqual(maintenant);
      });

      it("transmet à l'adaptateur l'autorité d'homologation du dossier en cours", async () => {
        // @ts-expect-error on ne recharge que le nécessaire
        testeur.middleware().reinitialise({
          serviceARenvoyer: unServiceV2()
            .avecId('456')
            .avecDossiers([
              unDossier(creeReferentielV2()).avecAutorite('Jean Dupond', 'RSSI')
                .donnees,
            ])
            .construis(),
        });
        let donneesRecues: DonneesSupportCommissionHomologation | undefined;
        testeur.adaptateurPowerpoint().genereSupportCommissionHomologation =
          async (donnees: DonneesSupportCommissionHomologation) => {
            donneesRecues = donnees;
            return Buffer.from('contenu pptx');
          };

        await testeur.get(
          '/api/service/456/pptx/supportCommissionHomologation.pptx'
        );

        expect(donneesRecues?.autorite).toEqual({
          nom: 'Jean Dupond',
          fonction: 'RSSI',
        });
      });

      it("transmet à l'adaptateur les pièces du dossier en cours", async () => {
        // @ts-expect-error on ne recharge que le nécessaire
        testeur.middleware().reinitialise({
          serviceARenvoyer: unServiceV2()
            .avecId('456')
            .avecDossiers([
              unDossier(creeReferentielV2()).avecAvis([
                {
                  collaborateurs: ['Jean Dupond'],
                  statut: 'favorable',
                  dureeValidite: 'unAn',
                },
              ]).donnees,
            ])
            .construis(),
        });
        let donneesRecues: DonneesSupportCommissionHomologation | undefined;
        testeur.adaptateurPowerpoint().genereSupportCommissionHomologation =
          async (donnees: DonneesSupportCommissionHomologation) => {
            donneesRecues = donnees;
            return Buffer.from('contenu pptx');
          };

        await testeur.get(
          '/api/service/456/pptx/supportCommissionHomologation.pptx'
        );

        expect(donneesRecues?.piecesDuDossier).toContainEqual({
          intitule: 'Avis écrits de Jean Dupond',
          intituleAbrege: 'Avis écrits des collaborateurs',
          source: 'Utilisateur',
          cochee: false,
        });
      });

      it("transmet à l'adaptateur le contexte du service", async () => {
        // @ts-expect-error on ne recharge que le nécessaire
        testeur.middleware().reinitialise({
          serviceARenvoyer: unServiceV2()
            .avecId('456')
            .avecDescription(
              uneDescriptionV2Valide()
                .avecPresentation('Un portail de démarches en ligne')
                .donneesDescription()
            )
            .avecDossiers([unDossier(creeReferentielV2()).donnees])
            .construis(),
        });
        let donneesRecues: DonneesSupportCommissionHomologation | undefined;
        testeur.adaptateurPowerpoint().genereSupportCommissionHomologation =
          async (donnees: DonneesSupportCommissionHomologation) => {
            donneesRecues = donnees;
            return Buffer.from('contenu pptx');
          };

        await testeur.get(
          '/api/service/456/pptx/supportCommissionHomologation.pptx'
        );

        expect(donneesRecues?.contexte.description).toBe(
          'Un portail de démarches en ligne'
        );
      });

      it("transmet à l'adaptateur les besoins de sécurité du service", async () => {
        // @ts-expect-error on ne recharge que le nécessaire
        testeur.middleware().reinitialise({
          serviceARenvoyer: unServiceV2()
            .avecId('456')
            .avecDescription(
              uneDescriptionV2Valide()
                .avecNiveauSecurite('niveau3')
                .donneesDescription()
            )
            .avecDossiers([unDossier(creeReferentielV2()).donnees])
            .construis(),
        });
        let donneesRecues: DonneesSupportCommissionHomologation | undefined;
        testeur.adaptateurPowerpoint().genereSupportCommissionHomologation =
          async (donnees: DonneesSupportCommissionHomologation) => {
            donneesRecues = donnees;
            return Buffer.from('contenu pptx');
          };

        await testeur.get(
          '/api/service/456/pptx/supportCommissionHomologation.pptx'
        );

        expect(donneesRecues?.besoinsDeSecurite.niveau).toBe('Avancés');
      });

      it("transmet à l'adaptateur les cartographies des risques du service", async () => {
        // @ts-expect-error on ne recharge que le nécessaire
        testeur.middleware().reinitialise({
          serviceARenvoyer: unServiceV2()
            .avecId('456')
            .avecRisquesV2({
              risquesGeneraux: {},
              risquesSpecifiques: [
                {
                  id: '11111111-1111-1111-1111-111111111111',
                  identifiantNumerique: 'RS1',
                  intitule: 'Fuite des plannings',
                  categories: ['confidentialite'],
                  risqueBrut: { gravite: 3, vraisemblance: 4 },
                  gravite: 2,
                  vraisemblance: 1,
                },
              ],
            })
            .avecDossiers([unDossier(creeReferentielV2()).donnees])
            .construis(),
        });
        let donneesRecues: DonneesSupportCommissionHomologation | undefined;
        testeur.adaptateurPowerpoint().genereSupportCommissionHomologation =
          async (donnees: DonneesSupportCommissionHomologation) => {
            donneesRecues = donnees;
            return Buffer.from('contenu pptx');
          };

        await testeur.get(
          '/api/service/456/pptx/supportCommissionHomologation.pptx'
        );

        expect(donneesRecues?.cartographiesDesRisques.bruts).toContainEqual({
          identifiant: 'RS1',
          intitule: 'Fuite des plannings',
          description: '',
          gravite: 3,
          vraisemblance: 4,
          niveau: 'eleve',
        });
      });

      it("transmet à l'adaptateur l'indice cyber du service", async () => {
        // @ts-expect-error on ne recharge que le nécessaire
        testeur.middleware().reinitialise({
          serviceARenvoyer: unServiceV2()
            .avecId('456')
            .avecNomService('Mon service')
            .avecDossiers([unDossier(creeReferentielV2()).donnees])
            .construis(),
        });
        let donneesRecues: DonneesSupportCommissionHomologation | undefined;
        testeur.adaptateurPowerpoint().genereSupportCommissionHomologation =
          async (donnees: DonneesSupportCommissionHomologation) => {
            donneesRecues = donnees;
            return Buffer.from('contenu pptx');
          };

        await testeur.get(
          '/api/service/456/pptx/supportCommissionHomologation.pptx'
        );

        expect(donneesRecues?.indiceCyber.nomService).toBe('Mon service');
      });

      it("transmet à l'adaptateur les statistiques des mesures du service", async () => {
        const service = unServiceV2()
          .avecId('456')
          .avecDossiers([unDossier(creeReferentielV2()).donnees])
          .construis();
        // @ts-expect-error on ne recharge que le nécessaire
        testeur.middleware().reinitialise({ serviceARenvoyer: service });
        let donneesRecues: DonneesSupportCommissionHomologation | undefined;
        testeur.adaptateurPowerpoint().genereSupportCommissionHomologation =
          async (donnees: DonneesSupportCommissionHomologation) => {
            donneesRecues = donnees;
            return Buffer.from('contenu pptx');
          };

        await testeur.get(
          '/api/service/456/pptx/supportCommissionHomologation.pptx'
        );

        expect(
          donneesRecues?.statistiquesDesMesures.nombreDeMesuresGenerales
        ).toBe(service.nombreTotalMesuresGenerales());
      });

      it("transmet à l'adaptateur les exigences restantes du service", async () => {
        const referentiel = creeReferentielV2();
        const service = unServiceV2(referentiel)
          .avecId('456')
          .avecDossiers([unDossier(referentiel).donnees])
          .avecMesures(
            new Mesures(
              {
                mesuresSpecifiques: mesuresSpecifiquesDeTest([
                  {
                    description: 'Chiffrer les exports de données RH',
                    categorie: 'protection',
                    statut: 'enCours',
                  },
                ]),
              },
              referentiel
            )
          )
          .construis();
        // @ts-expect-error on ne recharge que le nécessaire
        testeur.middleware().reinitialise({ serviceARenvoyer: service });
        let donneesRecues: DonneesSupportCommissionHomologation | undefined;
        testeur.adaptateurPowerpoint().genereSupportCommissionHomologation =
          async (donnees: DonneesSupportCommissionHomologation) => {
            donneesRecues = donnees;
            return Buffer.from('contenu pptx');
          };

        await testeur.get(
          '/api/service/456/pptx/supportCommissionHomologation.pptx'
        );

        expect(
          donneesRecues?.exigencesRestantes.map(
            ({ description }) => description
          )
        ).toEqual(['Chiffrer les exports de données RH']);
      });

      it("transmet à l'adaptateur l'annexe des mesures du service", async () => {
        const referentiel = creeReferentielV2();
        const service = unServiceV2(referentiel)
          .avecId('456')
          .avecDossiers([unDossier(referentiel).donnees])
          .avecMesures(
            new Mesures(
              {
                mesuresSpecifiques: mesuresSpecifiquesDeTest([
                  {
                    description: 'Chiffrer les exports de données RH',
                    categorie: 'protection',
                    statut: 'enCours',
                  },
                ]),
              },
              referentiel
            )
          )
          .construis();
        // @ts-expect-error on ne recharge que le nécessaire
        testeur.middleware().reinitialise({ serviceARenvoyer: service });
        let donneesRecues: DonneesSupportCommissionHomologation | undefined;
        testeur.adaptateurPowerpoint().genereSupportCommissionHomologation =
          async (donnees: DonneesSupportCommissionHomologation) => {
            donneesRecues = donnees;
            return Buffer.from('contenu pptx');
          };

        await testeur.get(
          '/api/service/456/pptx/supportCommissionHomologation.pptx'
        );

        expect(
          donneesRecues?.annexeDesMesures.find(
            ({ statut }) => statut === 'enCours'
          )?.mesures
        ).toEqual([
          {
            description: 'Chiffrer les exports de données RH',
            categorie: 'Protection',
            criticite: 'Spécifique',
            referentiel: 'Mesures ajoutées',
          },
        ]);
      });

      it("transmet à l'adaptateur les avis des membres du dossier en cours", async () => {
        // @ts-expect-error on ne recharge que le nécessaire
        testeur.middleware().reinitialise({
          serviceARenvoyer: unServiceV2()
            .avecId('456')
            .avecDossiers([
              unDossier(creeReferentielV2()).avecAvis([
                {
                  collaborateurs: ['Jean Dupond', 'Marie Curie'],
                  statut: 'favorable',
                  dureeValidite: 'unAn',
                  commentaires: 'Rien à signaler',
                },
              ]).donnees,
            ])
            .construis(),
        });
        let donneesRecues: DonneesSupportCommissionHomologation | undefined;
        testeur.adaptateurPowerpoint().genereSupportCommissionHomologation =
          async (donnees: DonneesSupportCommissionHomologation) => {
            donneesRecues = donnees;
            return Buffer.from('contenu pptx');
          };

        await testeur.get(
          '/api/service/456/pptx/supportCommissionHomologation.pptx'
        );

        expect(donneesRecues?.avisDesMembres).toEqual([
          {
            membres: 'Jean Dupond, Marie Curie',
            avis: 'Favorable',
            duree: '1 an',
            commentaire: 'Rien à signaler',
          },
        ]);
      });

      it("transmet à l'adaptateur les homologations précédentes, situées par rapport à la date du jour", async () => {
        testeur.adaptateurHorloge().maintenant = () => new Date(2026, 10, 9);
        const referentiel = creeReferentielV2();
        // @ts-expect-error on ne recharge que le nécessaire
        testeur.middleware().reinitialise({
          serviceARenvoyer: unServiceV2()
            .avecId('456')
            .avecDossiers([
              unDossier(referentiel)
                .quiEstComplet()
                .avecDecision('2025-11-01', 'unAn').donnees,
              unDossier(referentiel).donnees,
            ])
            .construis(),
        });
        let donneesRecues: DonneesSupportCommissionHomologation | undefined;
        testeur.adaptateurPowerpoint().genereSupportCommissionHomologation =
          async (donnees: DonneesSupportCommissionHomologation) => {
            donneesRecues = donnees;
            return Buffer.from('contenu pptx');
          };

        await testeur.get(
          '/api/service/456/pptx/supportCommissionHomologation.pptx'
        );

        expect(
          donneesRecues?.homologationsPrecedentes.map(
            ({ validite }) => validite
          )
        ).toEqual(['pour 1 an, échue le 01/11/2026']);
      });

      it('sert un pptx lisible, généré par le vrai adaptateur', async () => {
        testeur.adaptateurHorloge().maintenant = () => new Date(2026, 10, 9);
        const vraiAdaptateur = new AdaptateurPowerpointAutomizer();
        testeur.adaptateurPowerpoint().genereSupportCommissionHomologation = (
          donnees: DonneesSupportCommissionHomologation
        ) => vraiAdaptateur.genereSupportCommissionHomologation(donnees);

        const reponse = await recupereFichierBinaire(
          '/api/service/456/pptx/supportCommissionHomologation.pptx'
        );

        expect(await contenuSlide(reponse.body, 1)).toContain(
          '<a:t>09/11/2026</a:t>'
        );
      });
    });
  });
});
