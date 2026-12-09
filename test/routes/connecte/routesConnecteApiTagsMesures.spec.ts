import testeurMSS from '../testeurMSS.js';
import { unService } from '../../constructeurs/constructeurService.js';
import {
  Permissions,
  Rubriques,
} from '../../../src/modeles/autorisations/gestionDroits.ts';
import { Tag, TagsMesure } from '../../../src/modeles/tagsMesure.ts';
import { unUUID } from '../../constructeurs/UUID.ts';
import { UUID } from '../../../src/typesBasiques.ts';

const { ECRITURE } = Permissions;
const { SECURISER } = Rubriques;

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

  describe('quand requête GET sur `/api/tags-mesures/utilisateur`', () => {
    beforeEach(() => {
      testeur.middleware().reinitialise({
        idUtilisateur: 'U1',
        featureFlags: { avecTagsMesures: true },
      });
    });

    it("renvoie les tags de l'utilisateur courant", async () => {
      let idUtilisateurRecu: UUID | undefined;
      testeur.depotDonnees().tagsDeUtilisateur = async (
        idUtilisateur: UUID
      ) => {
        idUtilisateurRecu = idUtilisateur;
        return ['API', 'Pentest'];
      };

      const reponse = await testeur.get('/api/tags-mesures/utilisateur');

      expect(reponse.status).toBe(200);
      expect(idUtilisateurRecu).toBe('U1');
      expect(reponse.body).toEqual(['API', 'Pentest']);
    });
  });

  describe('quand requête PUT sur `/api/tags-mesures/service/:id`', () => {
    const idService = unUUID('S');
    const url = `/api/tags-mesures/service/${idService}`;
    let idServiceRecu: UUID | undefined;
    let tagsSauvegardes: TagsMesure[];

    beforeEach(() => {
      testeur.middleware().reinitialise({
        idUtilisateur: 'U1',
        serviceARenvoyer: unService().avecId(idService).construis(),
        featureFlags: { avecTagsMesures: true },
      });
      idServiceRecu = undefined;
      tagsSauvegardes = [];
      testeur.depotDonnees().sauvegardeTagsMesures = async (
        idServiceSauvegarde: UUID,
        tagsMesures: TagsMesure[]
      ) => {
        idServiceRecu = idServiceSauvegarde;
        tagsSauvegardes.push(...tagsMesures);
      };
    });

    const unePayloadAvec = (tags: Tag[] = ['Pentest']) => ({
      mesures: [{ idMesure: 'RECENSEMENT.1', tags }],
    });

    it("vérifie que l'utilisateur a accepté les CGU", async () => {
      await testeur
        .middleware()
        .verifieRequeteExigeAcceptationCGU(testeur.app(), {
          method: 'put',
          url,
        });
    });

    it('recherche le service correspondant', async () => {
      await testeur
        .middleware()
        .verifieRechercheService(
          [{ niveau: ECRITURE, rubrique: SECURISER }],
          testeur.app(),
          { method: 'put', url, data: unePayloadAvec() }
        );
    });

    it('sauvegarde les tags de chaque mesure reçue', async () => {
      const reponse = await testeur.put(url, {
        mesures: [
          { idMesure: 'RECENSEMENT.1', tags: ['Pentest'] },
          { idMesure: unUUID('M'), tags: ['Spécifique'] },
        ],
      });

      expect(reponse.status).toBe(200);
      expect(idServiceRecu).toBe(idService);
      expect(tagsSauvegardes.map((t) => t.donnees())).toEqual([
        { idService, idMesure: 'RECENSEMENT.1', tags: ['Pentest'] },
        { idService, idMesure: unUUID('M'), tags: ['Spécifique'] },
      ]);
    });

    it('nettoie les tags reçus des espaces superflus et des doublons', async () => {
      await testeur.put(url, unePayloadAvec([' Pentest ', 'Pentest', 'API']));

      expect(tagsSauvegardes[0].donnees().tags).toEqual(['Pentest', 'API']);
    });

    it('distingue les tags qui ne diffèrent que par la casse', async () => {
      await testeur.put(url, unePayloadAvec(['Prod', 'prod']));

      expect(tagsSauvegardes[0].donnees().tags).toEqual(['Prod', 'prod']);
    });

    describe('jette une erreur 400 si…', () => {
      it.each([
        { cas: 'les mesures sont absentes', payload: {} },
        { cas: 'les mesures sont vides', payload: { mesures: [] } },
        {
          cas: "l'id de mesure est absent",
          payload: { mesures: [{ tags: ['Pentest'] }] },
        },
        // @ts-expect-error On force ici une payload "non liste"
        { cas: 'les tags ne sont pas une liste', payload: unePayloadAvec('X') },
        { cas: 'un tag est vide', payload: unePayloadAvec(['  ']) },
        {
          cas: 'une même mesure est reçue plusieurs fois',
          payload: {
            mesures: [
              { idMesure: 'RECENSEMENT.1', tags: ['Pentest'] },
              { idMesure: 'RECENSEMENT.1', tags: ['API'] },
            ],
          },
        },
        {
          cas: 'un tag dépasse 50 caractères',
          payload: unePayloadAvec(['a'.repeat(51)]),
        },
      ])('$cas', async ({ payload }) => {
        const reponse = await testeur.put(url, payload);

        expect(reponse.status).toBe(400);
        expect(tagsSauvegardes).toHaveLength(0);
      });
    });
  });
});
