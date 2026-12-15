import testeurMSS from '../testeurMSS.js';
import { UUID } from '../../../src/typesBasiques.ts';
import { unUUIDRandom } from '../../constructeurs/UUID.ts';
import { TagDetaille } from '../../../src/modeles/tagsMesure.types.ts';

describe('Le serveur MSS des routes privées /api/utilisateur/tags-mesures', () => {
  const testeur = testeurMSS();

  beforeEach(() => testeur.initialise());

  describe('quand requête GET sur `/api/utilisateur/tags-mesures`', () => {
    beforeEach(() => {
      testeur.middleware().reinitialise({
        idUtilisateur: 'U1',
        featureFlags: { avecTagsMesures: true },
      });
    });

    it("vérifie que l'utilisateur a accepté les CGU", async () => {
      await testeur
        .middleware()
        .verifieRequeteExigeAcceptationCGU(
          testeur.app(),
          '/api/utilisateur/tags-mesures'
        );
    });

    it('répond 404 si le feature flag des tags de mesures est désactivé', async () => {
      testeur.middleware().reinitialise({
        idUtilisateur: 'U1',
        featureFlags: { avecTagsMesures: false },
      });

      const reponse = await testeur.get('/api/utilisateur/tags-mesures');

      expect(reponse.status).toBe(404);
    });

    it("renvoie les tags de l'utilisateur courant", async () => {
      let idUtilisateurRecu: UUID | undefined;
      testeur.depotDonnees().tagsDeUtilisateur = async (
        idUtilisateurDemande: UUID
      ) => {
        idUtilisateurRecu = idUtilisateurDemande;
        return ['API', 'Pentest'];
      };

      const reponse = await testeur.get('/api/utilisateur/tags-mesures');

      expect(reponse.status).toBe(200);
      expect(idUtilisateurRecu).toBe('U1');
      expect(reponse.body).toEqual(['API', 'Pentest']);
    });
  });

  describe('quand requête GET sur `/api/utilisateur/tags-mesures/details`', () => {
    beforeEach(() => {
      testeur.middleware().reinitialise({
        idUtilisateur: 'U1',
        featureFlags: { avecTagsMesures: true },
      });
    });

    it("vérifie que l'utilisateur a accepté les CGU", async () => {
      await testeur
        .middleware()
        .verifieRequeteExigeAcceptationCGU(
          testeur.app(),
          '/api/utilisateur/tags-mesures/details'
        );
    });

    it('répond 404 si le feature flag des tags de mesures est désactivé', async () => {
      testeur.middleware().reinitialise({
        idUtilisateur: 'U1',
        featureFlags: { avecTagsMesures: false },
      });

      const reponse = await testeur.get(
        '/api/utilisateur/tags-mesures/details'
      );

      expect(reponse.status).toBe(404);
    });

    it("renvoie les tags détaillés de l'utilisateur courant", async () => {
      let idUtilisateurRecu: UUID | undefined;
      const tagsDetailles: TagDetaille[] = [
        {
          tag: 'API',
          idServices: ['df5c1899-5458-44b6-9844-f089d9fcee31'],
          nombreMesures: 3,
        },
      ];
      testeur.depotDonnees().tagsDetaillesDeUtilisateur = async (
        idUtilisateurDemande: UUID
      ) => {
        idUtilisateurRecu = idUtilisateurDemande;
        return tagsDetailles;
      };

      const reponse = await testeur.get(
        '/api/utilisateur/tags-mesures/details'
      );

      expect(reponse.status).toBe(200);
      expect(idUtilisateurRecu).toBe('U1');
      expect(reponse.body).toEqual(tagsDetailles);
    });
  });

  describe('quand requête DELETE sur `/api/utilisateur/tags-mesures`', () => {
    const url = '/api/utilisateur/tags-mesures';
    const unePayloadValide = () => ({
      tag: 'API',
      idServices: [unUUIDRandom(), unUUIDRandom()],
    });

    beforeEach(() => {
      testeur.middleware().reinitialise({
        idUtilisateur: 'U1',
        featureFlags: { avecTagsMesures: true },
      });
    });

    it("vérifie que l'utilisateur a accepté les CGU", async () => {
      await testeur
        .middleware()
        .verifieRequeteExigeAcceptationCGU(testeur.app(), {
          method: 'delete',
          url,
        });
    });

    it('répond 404 si le feature flag des tags de mesures est désactivé', async () => {
      testeur.middleware().reinitialise({
        idUtilisateur: 'U1',
        featureFlags: { avecTagsMesures: false },
      });

      const reponse = await testeur.delete(url, unePayloadValide());

      expect(reponse.status).toBe(404);
    });

    it('répond 200 si la payload est valide', async () => {
      const reponse = await testeur.delete(url, unePayloadValide());

      expect(reponse.status).toBe(200);
    });

    describe('jette une erreur 400 si…', () => {
      it.each([
        { cas: 'le tag est absent', payload: { idServices: [unUUIDRandom()] } },
        {
          cas: "le tag n'est pas une chaîne",
          payload: { tag: 12, idServices: [unUUIDRandom()] },
        },
        {
          cas: 'le tag est vide',
          payload: { tag: '  ', idServices: [unUUIDRandom()] },
        },
        {
          cas: 'le tag dépasse 50 caractères',
          payload: { tag: 'a'.repeat(51), idServices: [unUUIDRandom()] },
        },
        { cas: 'les ids de services sont absents', payload: { tag: 'API' } },
        {
          cas: 'les ids de services ne sont pas une liste',
          payload: { tag: 'API', idServices: unUUIDRandom() },
        },
        {
          cas: 'les ids de services sont vides',
          payload: { tag: 'API', idServices: [] },
        },
        {
          cas: "un id de service n'est pas un UUID",
          payload: { tag: 'API', idServices: ['pas-un-uuid'] },
        },
        {
          cas: 'la payload contient une propriété inattendue',
          payload: { ...unePayloadValide(), autre: 'x' },
        },
      ])('$cas', async ({ payload }) => {
        const reponse = await testeur.delete(url, payload);

        expect(reponse.status).toBe(400);
      });
    });
  });
});
