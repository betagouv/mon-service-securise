import testeurMSS from '../testeurMSS.js';
import { UUID } from '../../../src/typesBasiques.ts';
import { unUUIDRandom } from '../../constructeurs/UUID.ts';
import { TagDetaille } from '../../../src/modeles/tagsMesure.types.ts';
import { TagsDuService } from '../../../src/modeles/tagsDuService.ts';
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

  describe('sur les routes de modification `/api/utilisateur/tags-mesures/:tag`', () => {
    const idService1 = unUUIDRandom();
    const idService2 = unUUIDRandom();
    const urlDe = (tag: string) =>
      `/api/utilisateur/tags-mesures/${encodeURIComponent(tag)}`;

    const tagsPersistesDe = async (idService: UUID) =>
      (await testeur.depotDonnees().tagsDuService(idService)).donnees().mesures;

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
      await depot.sauvegardeTagsDesServices([
        TagsDuService.hydrate(idService1, [
          { idMesure: 'RECENSEMENT.1', tags: ['API', 'Pentest'] },
        ]),
        TagsDuService.hydrate(idService2, [
          { idMesure: 'RECENSEMENT.2', tags: ['API'] },
        ]),
      ]);
    });

    describe('quand requête DELETE', () => {
      it("vérifie que l'utilisateur a accepté les CGU", async () => {
        await testeur
          .middleware()
          .verifieRequeteExigeAcceptationCGU(testeur.app(), {
            method: 'delete',
            url: urlDe('API'),
          });
      });

      it('répond 404 si le feature flag des tags de mesures est désactivé', async () => {
        testeur.middleware().reinitialise({
          idUtilisateur: 'U1',
          featureFlags: { avecTagsMesures: false },
        });

        const reponse = await testeur.delete(urlDe('API'));

        expect(reponse.status).toBe(404);
      });

      it("retire le tag des mesures des services de l'utilisateur", async () => {
        const reponse = await testeur.delete(urlDe('API'));

        expect(reponse.status).toBe(200);
        expect(await tagsPersistesDe(idService1)).toEqual([
          { idMesure: 'RECENSEMENT.1', tags: ['Pentest'] },
        ]);
        expect(await tagsPersistesDe(idService2)).toEqual([
          { idMesure: 'RECENSEMENT.2', tags: [] },
        ]);
      });

      it('accepte un tag contenant des caractères spéciaux', async () => {
        await testeur
          .depotDonnees()
          .sauvegardeTagsDesServices([
            TagsDuService.hydrate(idService1, [
              { idMesure: 'RECENSEMENT.1', tags: ['Front/Back ?'] },
            ]),
          ]);

        await testeur.delete(urlDe('Front/Back ?'));

        expect(await tagsPersistesDe(idService1)).toEqual([
          { idMesure: 'RECENSEMENT.1', tags: [] },
        ]);
      });

      it('jette une erreur 400 si le tag dépasse 50 caractères', async () => {
        const reponse = await testeur.delete(urlDe('a'.repeat(51)));

        expect(reponse.status).toBe(400);
      });
    });

    describe('quand requête PATCH', () => {
      it("vérifie que l'utilisateur a accepté les CGU", async () => {
        await testeur
          .middleware()
          .verifieRequeteExigeAcceptationCGU(testeur.app(), {
            method: 'patch',
            url: urlDe('API'),
          });
      });

      it('répond 404 si le feature flag des tags de mesures est désactivé', async () => {
        testeur.middleware().reinitialise({
          idUtilisateur: 'U1',
          featureFlags: { avecTagsMesures: false },
        });

        const reponse = await testeur.patch(urlDe('API'), {
          apres: 'Interface API',
        });

        expect(reponse.status).toBe(404);
      });

      it("renomme le tag dans les mesures des services de l'utilisateur", async () => {
        const reponse = await testeur.patch(urlDe('API'), {
          apres: 'Interface API',
        });

        expect(reponse.status).toBe(200);
        expect(await tagsPersistesDe(idService1)).toEqual([
          { idMesure: 'RECENSEMENT.1', tags: ['Interface API', 'Pentest'] },
        ]);
        expect(await tagsPersistesDe(idService2)).toEqual([
          { idMesure: 'RECENSEMENT.2', tags: ['Interface API'] },
        ]);
      });

      it('supprime les espaces autour du nouveau nom', async () => {
        await testeur.patch(urlDe('API'), { apres: '  Interface API  ' });

        expect(await tagsPersistesDe(idService2)).toEqual([
          { idMesure: 'RECENSEMENT.2', tags: ['Interface API'] },
        ]);
      });

      it("jette une erreur 400 si l'ancien nom dépasse 50 caractères", async () => {
        const reponse = await testeur.patch(urlDe('a'.repeat(51)), {
          apres: 'Interface API',
        });

        expect(reponse.status).toBe(400);
      });

      describe('jette une erreur 400 si…', () => {
        it.each([
          { cas: 'le nouveau nom est absent', payload: {} },
          {
            cas: "le nouveau nom n'est pas une chaîne",
            payload: { apres: 12 },
          },
          { cas: 'le nouveau nom est vide', payload: { apres: '  ' } },
          {
            cas: 'le nouveau nom dépasse 50 caractères',
            payload: { apres: 'a'.repeat(51) },
          },
          {
            cas: 'la payload contient une propriété inattendue',
            payload: { apres: 'Interface API', autre: 'x' },
          },
        ])('$cas', async ({ payload }) => {
          const reponse = await testeur.patch(urlDe('API'), payload);

          expect(reponse.status).toBe(400);
        });
      });
    });
  });
});
