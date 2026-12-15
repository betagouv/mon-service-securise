import testeurMSS from '../testeurMSS.js';
import { UUID } from '../../../src/typesBasiques.ts';
import { unUUIDRandom } from '../../constructeurs/UUID.ts';
import { TagDetaille } from '../../../src/modeles/tagsMesure.types.ts';
import { TagsMesure } from '../../../src/modeles/tagsMesure.ts';
import { uneAutorisation } from '../../constructeurs/constructeurAutorisation.js';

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
    const idService1 = unUUIDRandom();
    const idService2 = unUUIDRandom();
    const unePayloadValide = () => ({
      tag: 'API',
      idServices: [idService1, idService2],
    });
    beforeEach(async () => {
      testeur.middleware().reinitialise({
        idUtilisateur: 'U1',
        featureFlags: { avecTagsMesures: true },
      });
      const depot = testeur.depotDonnees();
      await depot.sauvegardeAutorisation(
        uneAutorisation().deProprietaire('U1', idService1).construis()
      );
      await depot.sauvegardeAutorisation(
        uneAutorisation().deProprietaire('U1', idService2).construis()
      );
      await depot.sauvegardeTagsMesures(idService1, [
        TagsMesure.hydrate(idService1, {
          idMesure: 'RECENSEMENT.1',
          tags: ['API', 'Pentest'],
        }),
      ]);
      await depot.sauvegardeTagsMesures(idService2, [
        TagsMesure.hydrate(idService2, {
          idMesure: 'RECENSEMENT.2',
          tags: ['API'],
        }),
      ]);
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

    it('retire le tag de chaque mesure des services demandés', async () => {
      await testeur.delete(url, unePayloadValide());

      const tagsPersistes = await testeur
        .depotDonnees()
        .tagsDesMesuresDesServices('U1', [idService1, idService2]);
      expect(tagsPersistes.map((t: TagsMesure) => t.donnees())).toEqual([
        { idService: idService1, idMesure: 'RECENSEMENT.1', tags: ['Pentest'] },
        { idService: idService2, idMesure: 'RECENSEMENT.2', tags: [] },
      ]);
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

  describe('quand requête PATCH sur `/api/utilisateur/tags-mesures`', () => {
    const url = '/api/utilisateur/tags-mesures';
    const idService1 = unUUIDRandom();
    const idService2 = unUUIDRandom();
    const unePayloadValide = () => ({
      avant: 'API',
      apres: 'Interface API',
      idServices: [idService1, idService2],
    });

    beforeEach(async () => {
      testeur.middleware().reinitialise({
        idUtilisateur: 'U1',
        featureFlags: { avecTagsMesures: true },
      });
      const depot = testeur.depotDonnees();
      await depot.sauvegardeAutorisation(
        uneAutorisation().deProprietaire('U1', idService1).construis()
      );
      await depot.sauvegardeAutorisation(
        uneAutorisation().deProprietaire('U1', idService2).construis()
      );
      await depot.sauvegardeTagsMesures(idService1, [
        TagsMesure.hydrate(idService1, {
          idMesure: 'RECENSEMENT.1',
          tags: ['API', 'Pentest'],
        }),
      ]);
      await depot.sauvegardeTagsMesures(idService2, [
        TagsMesure.hydrate(idService2, {
          idMesure: 'RECENSEMENT.2',
          tags: ['API'],
        }),
      ]);
    });

    const tagsPersistesDe = async (idsServices: UUID[]) =>
      (
        await testeur
          .depotDonnees()
          .tagsDesMesuresDesServices('U1', idsServices)
      ).map((t: TagsMesure) => t.donnees());

    it("vérifie que l'utilisateur a accepté les CGU", async () => {
      await testeur
        .middleware()
        .verifieRequeteExigeAcceptationCGU(testeur.app(), {
          method: 'patch',
          url,
        });
    });

    it('répond 404 si le feature flag des tags de mesures est désactivé', async () => {
      testeur.middleware().reinitialise({
        idUtilisateur: 'U1',
        featureFlags: { avecTagsMesures: false },
      });

      const reponse = await testeur.patch(url, unePayloadValide());

      expect(reponse.status).toBe(404);
    });

    it('répond 200 si la payload est valide', async () => {
      const reponse = await testeur.patch(url, unePayloadValide());

      expect(reponse.status).toBe(200);
    });

    it('renomme le tag dans chaque mesure des services demandés', async () => {
      await testeur.patch(url, unePayloadValide());

      expect(await tagsPersistesDe([idService1, idService2])).toEqual([
        {
          idService: idService1,
          idMesure: 'RECENSEMENT.1',
          tags: ['Interface API', 'Pentest'],
        },
        {
          idService: idService2,
          idMesure: 'RECENSEMENT.2',
          tags: ['Interface API'],
        },
      ]);
    });

    it('ne touche pas aux services non demandés', async () => {
      await testeur.patch(url, {
        ...unePayloadValide(),
        idServices: [idService1],
      });

      expect(await tagsPersistesDe([idService2])).toEqual([
        { idService: idService2, idMesure: 'RECENSEMENT.2', tags: ['API'] },
      ]);
    });

    it('supprime les espaces autour du nouveau nom', async () => {
      await testeur.patch(url, {
        ...unePayloadValide(),
        apres: '  Interface API  ',
        idServices: [idService2],
      });

      expect(await tagsPersistesDe([idService2])).toEqual([
        {
          idService: idService2,
          idMesure: 'RECENSEMENT.2',
          tags: ['Interface API'],
        },
      ]);
    });

    describe('jette une erreur 400 si…', () => {
      it.each([
        {
          cas: "l'ancien nom est absent",
          payload: { apres: 'Interface API', idServices: [unUUIDRandom()] },
        },
        {
          cas: "l'ancien nom n'est pas une chaîne",
          payload: { ...unePayloadValide(), avant: 12 },
        },
        {
          cas: "l'ancien nom est vide",
          payload: { ...unePayloadValide(), avant: '' },
        },
        {
          cas: "l'ancien nom dépasse 50 caractères",
          payload: { ...unePayloadValide(), avant: 'a'.repeat(51) },
        },
        {
          cas: 'le nouveau nom est absent',
          payload: { avant: 'API', idServices: [unUUIDRandom()] },
        },
        {
          cas: "le nouveau nom n'est pas une chaîne",
          payload: { ...unePayloadValide(), apres: 12 },
        },
        {
          cas: 'le nouveau nom est vide',
          payload: { ...unePayloadValide(), apres: '  ' },
        },
        {
          cas: 'le nouveau nom dépasse 50 caractères',
          payload: { ...unePayloadValide(), apres: 'a'.repeat(51) },
        },
        {
          cas: 'les ids de services sont absents',
          payload: { avant: 'API', apres: 'Interface API' },
        },
        {
          cas: 'les ids de services ne sont pas une liste',
          payload: { ...unePayloadValide(), idServices: unUUIDRandom() },
        },
        {
          cas: 'les ids de services sont vides',
          payload: { ...unePayloadValide(), idServices: [] },
        },
        {
          cas: "un id de service n'est pas un UUID",
          payload: { ...unePayloadValide(), idServices: ['pas-un-uuid'] },
        },
        {
          cas: 'la payload contient une propriété inattendue',
          payload: { ...unePayloadValide(), autre: 'x' },
        },
      ])('$cas', async ({ payload }) => {
        const reponse = await testeur.patch(url, payload);

        expect(reponse.status).toBe(400);
      });
    });
  });
});
