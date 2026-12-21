import testeurMSS from '../testeurMSS.js';
import {
  Permissions,
  Rubriques,
} from '../../../src/modeles/autorisations/gestionDroits.ts';
import {
  DonneesTagsDuService,
  TagsDuService,
} from '../../../src/modeles/tagsDuService.ts';
import { unUUID, unUUIDRandom } from '../../constructeurs/UUID.ts';
import { UUID } from '../../../src/typesBasiques.ts';

const { ECRITURE } = Permissions;
const { SECURISER } = Rubriques;

describe('Le serveur MSS des routes privées /api/services/tags-mesures', () => {
  const testeur = testeurMSS();
  const url = '/api/services/tags-mesures';
  const S1 = unUUIDRandom();
  const S2 = unUUIDRandom();

  const unePayloadAvec = (
    ajoutes: string[] = ['Pentest'],
    retires: string[] = []
  ) => ({
    services: [
      {
        idService: S1,
        mesures: [{ idMesure: 'RECENSEMENT.1', ajoutes, retires }],
      },
    ],
  });

  let tagsExistants: Record<UUID, TagsDuService>;
  let sauvegardes: DonneesTagsDuService[];

  beforeEach(async () => {
    await testeur.initialise();
    testeur.middleware().reinitialise({
      idUtilisateur: 'U1',
      featureFlags: { avecTagsMesures: true },
    });
    testeur.depotDonnees().accesAutoriseAUneListeDeService = async () => true;
    tagsExistants = {};
    sauvegardes = [];
    testeur.depotDonnees().tagsDesServices = async (idsServices: UUID[]) =>
      idsServices.map(
        (idService) =>
          tagsExistants[idService] ?? TagsDuService.hydrate(idService, [])
      );
    testeur.depotDonnees().sauvegardeTagsDesServices = async (
      tagsDesServices: TagsDuService[]
    ) => {
      sauvegardes.push(...tagsDesServices.map((t) => t.donnees()));
    };
  });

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

    const reponse = await testeur.patch(url, unePayloadAvec());

    expect(reponse.status).toBe(404);
  });

  it("vérifie que l'utilisateur peut modifier les mesures de tous les services", async () => {
    let demande: unknown[] = [];
    testeur.depotDonnees().accesAutoriseAUneListeDeService = async (
      ...parametres: unknown[]
    ) => {
      demande = parametres;
      return true;
    };

    await testeur.patch(url, {
      services: [
        {
          idService: S1,
          mesures: [{ idMesure: 'RECENSEMENT.1', ajoutes: ['A'], retires: [] }],
        },
        {
          idService: S2,
          mesures: [{ idMesure: 'RECENSEMENT.1', ajoutes: ['A'], retires: [] }],
        },
      ],
    });

    expect(demande).toEqual(['U1', [S1, S2], { [SECURISER]: ECRITURE }]);
  });

  it("répond 403 sans rien sauvegarder si l'utilisateur ne peut pas modifier l'un des services", async () => {
    testeur.depotDonnees().accesAutoriseAUneListeDeService = async () => false;

    const reponse = await testeur.patch(url, unePayloadAvec());

    expect(reponse.status).toBe(403);
    expect(sauvegardes).toHaveLength(0);
  });

  it('ajoute et retire les tags demandés sur les mesures de chaque service, puis les sauvegarde', async () => {
    tagsExistants[S1] = TagsDuService.hydrate(S1, [
      { idMesure: 'RECENSEMENT.1', tags: ['API', 'Obsolète'] },
    ]);

    const reponse = await testeur.patch(url, {
      services: [
        {
          idService: S1,
          mesures: [
            {
              idMesure: 'RECENSEMENT.1',
              ajoutes: ['Pentest'],
              retires: ['Obsolète'],
            },
          ],
        },
        {
          idService: S2,
          mesures: [
            { idMesure: unUUID('M'), ajoutes: ['Pentest'], retires: [] },
          ],
        },
      ],
    });

    expect(reponse.status).toBe(200);
    expect(sauvegardes).toEqual([
      {
        idService: S1,
        mesures: [{ idMesure: 'RECENSEMENT.1', tags: ['API', 'Pentest'] }],
      },
      {
        idService: S2,
        mesures: [{ idMesure: unUUID('M'), tags: ['Pentest'] }],
      },
    ]);
  });

  it('nettoie les tags reçus des espaces superflus et des doublons', async () => {
    await testeur.patch(url, unePayloadAvec([' Pentest ', 'Pentest']));

    expect(sauvegardes[0].mesures).toEqual([
      { idMesure: 'RECENSEMENT.1', tags: ['Pentest'] },
    ]);
  });

  describe('jette une erreur 400 si…', () => {
    const uneMesure = {
      idMesure: 'RECENSEMENT.1',
      ajoutes: ['A'],
      retires: [],
    };

    it.each([
      { cas: 'les services sont absents', payload: {} },
      { cas: 'les services sont vides', payload: { services: [] } },
      {
        cas: "l'id de service n'est pas un UUID",
        payload: {
          services: [{ idService: 'pas-un-uuid', mesures: [uneMesure] }],
        },
      },
      {
        cas: 'un même service est reçu plusieurs fois',
        payload: {
          services: [
            { idService: S1, mesures: [uneMesure] },
            { idService: S1, mesures: [uneMesure] },
          ],
        },
      },
      {
        cas: "les mesures d'un service sont vides",
        payload: { services: [{ idService: S1, mesures: [] }] },
      },
      {
        cas: 'une même mesure est reçue plusieurs fois pour un service',
        payload: {
          services: [{ idService: S1, mesures: [uneMesure, uneMesure] }],
        },
      },
      { cas: 'un tag est vide', payload: unePayloadAvec(['  ']) },
      {
        cas: 'un tag dépasse 50 caractères',
        payload: unePayloadAvec(['a'.repeat(51)]),
      },
      {
        cas: 'un tag est à la fois ajouté et retiré',
        payload: unePayloadAvec(['API'], ['API']),
      },
    ])('$cas', async ({ payload }) => {
      const reponse = await testeur.patch(url, payload);

      expect(reponse.status).toBe(400);
      expect(sauvegardes).toHaveLength(0);
    });
  });
});
