import testeurMSS from '../testeurMSS.js';
import { unService } from '../../constructeurs/constructeurService.js';
import {
  Permissions,
  Rubriques,
} from '../../../src/modeles/autorisations/gestionDroits.ts';
import { Tag } from '../../../src/modeles/tagsMesure.ts';
import {
  DonneesTagsDuService,
  TagsDuService,
} from '../../../src/modeles/tagsDuService.ts';
import { unUUID } from '../../constructeurs/UUID.ts';
import { UUID } from '../../../src/typesBasiques.ts';

const { ECRITURE } = Permissions;
const { SECURISER } = Rubriques;

describe('Le serveur MSS des routes privées /api/service/:id/tags-mesures', () => {
  const testeur = testeurMSS();
  const idService = unUUID('S');
  const url = `/api/service/${idService}/tags-mesures`;

  beforeEach(async () => {
    await testeur.initialise();
  });

  describe('quand le feature flag des tags de mesures est désactivé', () => {
    beforeEach(() => {
      testeur.middleware().reinitialise({
        idUtilisateur: 'U1',
        serviceARenvoyer: unService().avecId(idService).construis(),
        featureFlags: { avecTagsMesures: false },
      });
    });

    it('répond 404', async () => {
      const reponse = await testeur.put(url, {
        mesures: [{ idMesure: 'RECENSEMENT.1', tags: ['Pentest'] }],
      });

      expect(reponse.status).toBe(404);
    });
  });

  describe('quand requête PUT sur `/api/service/:id/tags-mesures`', () => {
    let tagsExistants: TagsDuService;
    let idServiceLu: UUID | undefined;
    let sauvegardes: DonneesTagsDuService[];

    beforeEach(() => {
      testeur.middleware().reinitialise({
        idUtilisateur: 'U1',
        serviceARenvoyer: unService().avecId(idService).construis(),
        featureFlags: { avecTagsMesures: true },
      });
      tagsExistants = TagsDuService.hydrate(idService, []);
      idServiceLu = undefined;
      sauvegardes = [];
      testeur.depotDonnees().tagsDuService = async (idServiceDemande: UUID) => {
        idServiceLu = idServiceDemande;
        return tagsExistants;
      };
      testeur.depotDonnees().sauvegardeTagsDesServices = async (
        tagsDesServices: TagsDuService[]
      ) => {
        sauvegardes.push(...tagsDesServices.map((t) => t.donnees()));
      };
    });

    const unePayloadAvec = (tags: Tag[] = ['Pentest']) => ({
      mesures: [{ idMesure: 'RECENSEMENT.1', tags }],
    });

    const tagsSauvegardesDe = (idMesure: string) =>
      sauvegardes[0].mesures.find((m) => m.idMesure === idMesure)?.tags;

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

    it('applique les tags de chaque mesure reçue aux tags du service, puis les sauvegarde', async () => {
      const reponse = await testeur.put(url, {
        mesures: [
          { idMesure: 'RECENSEMENT.1', tags: ['Pentest'] },
          { idMesure: unUUID('M'), tags: ['Spécifique'] },
        ],
      });

      expect(reponse.status).toBe(200);
      expect(idServiceLu).toBe(idService);
      expect(sauvegardes).toEqual([
        {
          idService,
          mesures: [
            { idMesure: 'RECENSEMENT.1', tags: ['Pentest'] },
            { idMesure: unUUID('M'), tags: ['Spécifique'] },
          ],
        },
      ]);
    });

    it('conserve les tags des autres mesures du service', async () => {
      tagsExistants = TagsDuService.hydrate(idService, [
        { idMesure: 'RECENSEMENT.2', tags: ['API'] },
      ]);

      await testeur.put(url, unePayloadAvec(['Pentest']));

      expect(tagsSauvegardesDe('RECENSEMENT.2')).toEqual(['API']);
    });

    it('nettoie les tags reçus des espaces superflus et des doublons', async () => {
      await testeur.put(url, unePayloadAvec([' Pentest ', 'Pentest', 'API']));

      expect(tagsSauvegardesDe('RECENSEMENT.1')).toEqual(['Pentest', 'API']);
    });

    it('distingue les tags qui ne diffèrent que par la casse', async () => {
      await testeur.put(url, unePayloadAvec(['Prod', 'prod']));

      expect(tagsSauvegardesDe('RECENSEMENT.1')).toEqual(['Prod', 'prod']);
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
        expect(sauvegardes).toHaveLength(0);
      });
    });
  });
});
