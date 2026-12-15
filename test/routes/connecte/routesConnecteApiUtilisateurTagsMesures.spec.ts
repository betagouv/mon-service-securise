import testeurMSS from '../testeurMSS.js';
import { UUID } from '../../../src/typesBasiques.ts';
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
});
