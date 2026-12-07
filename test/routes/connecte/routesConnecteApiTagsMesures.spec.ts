import testeurMSS from '../testeurMSS.js';

describe('Le serveur MSS des routes privées /api/tags-mesures', () => {
  const testeur = testeurMSS();

  beforeEach(async () => {
    await testeur.initialise();
  });

  describe('quand le feature flag des tags de mesures est désactivé', () => {
    beforeEach(() => {
      testeur.middleware().reinitialise({
        idUtilisateur: 'U1',
        featureFlags: { avecTagsMesures: false },
      });
    });

    it('répond 404', async () => {
      const reponse = await testeur.get('/api/tags-mesures');

      expect(reponse.status).toBe(404);
    });
  });
});
