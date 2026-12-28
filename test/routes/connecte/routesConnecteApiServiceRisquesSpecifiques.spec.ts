import { unService } from '../../constructeurs/constructeurService.js';
import Risques from '../../../src/modeles/risques.js';
import { ErreurRisqueInconnu } from '../../../src/erreurs.js';
import testeurMSS from '../testeurMSS.js';
import {
  Permissions,
  Rubriques,
} from '../../../src/modeles/autorisations/gestionDroits.js';
import { UUID } from '../../../src/typesBasiques.js';
import RisqueSpecifique from '../../../src/modeles/risqueSpecifique.js';
import { unUUIDRandom } from '../../constructeurs/UUID.js';
import { donneesReferentielDeTest } from '../../constructeurs/referentielDeTest.ts';

const { ECRITURE } = Permissions;
const { RISQUES } = Rubriques;

describe('Les routes API des risques spécifiques de services', () => {
  const testeur = testeurMSS();

  beforeEach(() => testeur.initialise());

  const unePayloadValideSauf = (cleValeur?: Record<string, unknown>) => ({
    niveauGravite: 'significatif',
    niveauVraisemblance: 'peuVraisemblable',
    commentaire: '',
    description: '',
    intitule: 'risque',
    categories: ['integrite'],
    ...cleValeur,
  });

  describe('quand requête POST sur `/api/service/:id/risquesSpecifiques', () => {
    beforeEach(() => {
      testeur.depotDonnees().ajouteRisqueSpecifiqueAService = async () => {};
    });

    it('recherche le service correspondant', async () => {
      await testeur
        .middleware()
        .verifieRechercheService(
          [{ niveau: ECRITURE, rubrique: RISQUES }],
          testeur.app(),
          {
            method: 'post',
            url: '/api/service/456/risquesSpecifiques',
          }
        );
    });

    describe('jette une erreur 400...', () => {
      it.each([
        { niveauGravite: undefined },
        { niveauVraisemblance: undefined },
        { commentaire: 123 },
        { description: 123 },
        { intitule: undefined },
        { categories: [] },
      ])('si la payload contient %s', async (donneesDuTest) => {
        const { status } = await testeur.post(
          '/api/service/456/risquesSpecifiques',
          unePayloadValideSauf(donneesDuTest)
        );
        expect(status).toBe(400);
      });

      it('si le commentaire dépasse 4000 caractères', async () => {
        const { status } = await testeur.post(
          '/api/service/456/risquesSpecifiques',
          unePayloadValideSauf({ commentaire: 'a'.repeat(4001) })
        );
        expect(status).toBe(400);
      });

      it('si la description dépasse 4000 caractères', async () => {
        const { status } = await testeur.post(
          '/api/service/456/risquesSpecifiques',
          unePayloadValideSauf({ description: 'a'.repeat(4001) })
        );
        expect(status).toBe(400);
      });
    });

    it('accepte un commentaire de 4000 caractères', async () => {
      const { status } = await testeur.post(
        '/api/service/456/risquesSpecifiques',
        unePayloadValideSauf({ commentaire: 'a'.repeat(4000) })
      );
      expect(status).toBe(201);
    });

    it('accepte une description de 4000 caractères', async () => {
      const { status } = await testeur.post(
        '/api/service/456/risquesSpecifiques',
        unePayloadValideSauf({ description: 'a'.repeat(4000) })
      );
      expect(status).toBe(201);
    });

    it("délègue au dépôt de donnée l'ajout du risque", async () => {
      let idServiceRecu;
      let idUtilisateurRecu;
      let donneesRecues;
      testeur.middleware().reinitialise({ idUtilisateur: 'U1' });
      testeur.depotDonnees().ajouteRisqueSpecifiqueAService = async (
        idService: UUID,
        idUtilisateur: UUID,
        donnees: RisqueSpecifique
      ) => {
        idServiceRecu = idService;
        idUtilisateurRecu = idUtilisateur;
        donneesRecues = donnees;
        Object.assign(donnees, { id: unUUIDRandom() });
      };

      await testeur.post(
        '/api/service/456/risquesSpecifiques',
        unePayloadValideSauf()
      );

      expect(idServiceRecu).toBe('456');
      expect(idUtilisateurRecu).toBe('U1');
      expect(donneesRecues!.intitule).to.eql('risque');
      expect(donneesRecues!.niveauGravite).to.eql('significatif');
      expect(donneesRecues!.niveauVraisemblance).to.eql('peuVraisemblable');
      expect(donneesRecues!.commentaire).to.eql('');
    });

    it('retourne la représentation du risque ajouté', async () => {
      const idRisqueAjoute = unUUIDRandom();
      testeur.depotDonnees().ajouteRisqueSpecifiqueAService = async (
        _: UUID,
        __: UUID,
        risque: RisqueSpecifique
      ) => {
        Object.assign(risque, { id: idRisqueAjoute });
        // eslint-disable-next-line no-param-reassign
        risque.identifiantNumerique = 'RS1';
      };

      const reponse = await testeur.post(
        '/api/service/456/risquesSpecifiques',
        unePayloadValideSauf()
      );

      expect(reponse.body.id).toBe(idRisqueAjoute);
      expect(reponse.body.identifiantNumerique).toBe('RS1');
    });
  });

  describe('quand requête PUT sur `/api/service/:id/risquesSpecifiques', () => {
    beforeEach(() => {
      testeur.referentiel().recharge(
        donneesReferentielDeTest({
          niveauxGravite: { unNiveau: {} },
          categoriesRisques: { disponibilite: 'Disponibilité' },
          vraisemblancesRisques: { unNiveauVraisemblance: {} },
        })
      );
      testeur.depotDonnees().metsAJourRisqueSpecifiqueDuService =
        async () => {};
      const serviceARenvoyer = unService(testeur.referentiel())
        .avecId('456')
        .avecRisques(
          new Risques({
            risquesSpecifiques: [
              // @ts-expect-error un risque spécifique peut ne pas encore être évalué
              {
                id: unUUIDRandom(),
                categories: ['disponibilite'],
                intitule: 'intitule1',
              },
            ],
          })
        )
        .construis();

      testeur
        .middleware()
        .reinitialise({ idUtilisateur: '999', serviceARenvoyer });
    });

    it("jette une erreur 400 si l'ID risque est invalide", async () => {
      const { status } = await testeur.put(
        '/api/service/456/risquesSpecifiques/pasUnUUID',
        {
          niveauGravite: 'inexistant',
          intitule: 'risque',
          categories: ['disponibilite'],
        }
      );
      expect(status).toBe(400);
    });

    it('recherche le service correspondant', async () => {
      await testeur
        .middleware()
        .verifieRechercheService(
          [{ niveau: ECRITURE, rubrique: RISQUES }],
          testeur.app(),
          { method: 'put', url: '/api/service/456/risquesSpecifiques/RS1' }
        );
    });

    describe('jette une erreur 400...', () => {
      it.each([
        { niveauGravite: undefined },
        { niveauVraisemblance: undefined },
        { commentaire: 123 },
        { description: 123 },
        { intitule: undefined },
        { categories: [] },
      ])('si la payload contient %s', async (donneesDuTest) => {
        const { status } = await testeur.put(
          `/api/service/456/risquesSpecifiques/${unUUIDRandom()}`,
          unePayloadValideSauf(donneesDuTest)
        );
        expect(status).toBe(400);
      });

      it('si le commentaire dépasse 4000 caractères', async () => {
        const { status } = await testeur.put(
          `/api/service/456/risquesSpecifiques/${unUUIDRandom()}`,
          unePayloadValideSauf({ commentaire: 'a'.repeat(4001) })
        );
        expect(status).toBe(400);
      });

      it('si la description dépasse 4000 caractères', async () => {
        const { status } = await testeur.put(
          `/api/service/456/risquesSpecifiques/${unUUIDRandom()}`,
          unePayloadValideSauf({ description: 'a'.repeat(4001) })
        );
        expect(status).toBe(400);
      });
    });

    it('accepte un commentaire de 4000 caractères', async () => {
      testeur.depotDonnees().metsAJourRisqueSpecifiqueDuService =
        async () => {};

      const { status } = await testeur.put(
        `/api/service/456/risquesSpecifiques/${unUUIDRandom()}`,
        unePayloadValideSauf({ commentaire: 'a'.repeat(4000) })
      );
      expect(status).toBe(200);
    });

    it('accepte une description de 4000 caractères', async () => {
      testeur.depotDonnees().metsAJourRisqueSpecifiqueDuService =
        async () => {};

      const { status } = await testeur.put(
        `/api/service/456/risquesSpecifiques/${unUUIDRandom()}`,
        unePayloadValideSauf({ description: 'a'.repeat(4000) })
      );
      expect(status).toBe(200);
    });

    it('renvoi une erreur 404 si le risque est introuvable', async () => {
      testeur.depotDonnees().metsAJourRisqueSpecifiqueDuService = async () => {
        throw new ErreurRisqueInconnu();
      };

      await testeur.verifieRequeteGenereErreurHTTP(
        404,
        'Le risque est introuvable',
        {
          method: 'put',
          url: `/api/service/456/risquesSpecifiques/${unUUIDRandom()}`,
          data: unePayloadValideSauf(),
        }
      );
    });

    it('délègue au dépôt de donnée la mise à jour du risque', async () => {
      let idServiceRecu;
      let idUtilisateurRecu;
      let donneesRecues;
      testeur.middleware().reinitialise({ idUtilisateur: 'U1' });
      testeur.depotDonnees().metsAJourRisqueSpecifiqueDuService = async (
        idService: UUID,
        idUtilisateur: UUID,
        donnees: RisqueSpecifique
      ) => {
        idServiceRecu = idService;
        idUtilisateurRecu = idUtilisateur;
        donneesRecues = donnees;
      };

      const idRisque = unUUIDRandom();
      await testeur.put(
        `/api/service/456/risquesSpecifiques/${idRisque}`,
        unePayloadValideSauf()
      );

      expect(idServiceRecu).toBe('456');
      expect(idUtilisateurRecu).toBe('U1');
      expect(donneesRecues!.id).to.eql(idRisque);
      expect(donneesRecues!.intitule).to.eql('risque');
      expect(donneesRecues!.niveauGravite).to.eql('significatif');
      expect(donneesRecues!.niveauVraisemblance).to.eql('peuVraisemblable');
      expect(donneesRecues!.commentaire).to.eql('');
    });

    it('retourne la représentation du risque modifié', async () => {
      testeur.depotDonnees().metsAJourRisqueSpecifiqueDuService =
        async () => {};

      const reponse = await testeur.put(
        `/api/service/456/risquesSpecifiques/${unUUIDRandom()}`,
        unePayloadValideSauf()
      );

      expect(reponse.body.intitule).toBe('risque');
    });
  });

  describe('quand requête DELETE sur `/api/service/:id/risquesSpecifiques/:idRisque', () => {
    beforeEach(() => {
      testeur.depotDonnees().supprimeRisqueSpecifiqueDuService = async () => {};
    });

    it('recherche le service correspondant', async () => {
      await testeur
        .middleware()
        .verifieRechercheService(
          [{ niveau: ECRITURE, rubrique: RISQUES }],
          testeur.app(),
          {
            method: 'delete',
            url: `/api/service/456/risquesSpecifiques/${unUUIDRandom()}`,
          }
        );
    });

    it("jette une erreur 400 si l'ID est invalide", async () => {
      const { status } = await testeur.delete(
        '/api/service/456/risquesSpecifiques/pasUnUUID'
      );

      expect(status).toBe(400);
    });

    it('délègue au dépôt de donnée la suppression du risque', async () => {
      let idServiceRecu;
      let idUtilisateurRecu;
      let idRisqueRecu;
      testeur.middleware().reinitialise({ idUtilisateur: 'U1' });
      testeur.depotDonnees().supprimeRisqueSpecifiqueDuService = async (
        idService: UUID,
        idUtilisateur: UUID,
        idRisque: UUID
      ) => {
        idServiceRecu = idService;
        idUtilisateurRecu = idUtilisateur;
        idRisqueRecu = idRisque;
      };

      const idRisque = unUUIDRandom();
      await testeur.delete(`/api/service/456/risquesSpecifiques/${idRisque}`);

      expect(idServiceRecu).toBe('456');
      expect(idUtilisateurRecu).toBe('U1');
      expect(idRisqueRecu).toBe(idRisque);
    });
  });
});
