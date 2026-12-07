import { DepotDonneesTagsMesures } from '../../src/depots/depotDonneesTagsMesures.ts';
import { PersistanceTS } from '../../src/adaptateurs/persistanceTS.interface.ts';
import { AdaptateurPersistanceMemoireTS } from '../../src/adaptateurs/adaptateurPersistanceMemoireTS.ts';
import { TagsMesure } from '../../src/modeles/tagsMesure.ts';
import { unUUID } from '../constructeurs/UUID.ts';

describe('Le dépôt de données des tags de mesures', () => {
  let persistance: PersistanceTS;

  beforeEach(() => {
    persistance = new AdaptateurPersistanceMemoireTS();
  });

  const unDepot = () => new DepotDonneesTagsMesures({ persistance });

  describe("sur demande des tags des mesures d'un service", () => {
    it('renvoie les tags de chaque mesure taguée du service', async () => {
      await persistance.sauvegardeTagsMesure({
        idService: unUUID('1'),
        idMesure: 'RECENSEMENT.1',
        tags: ['Pentest'],
      });
      await persistance.sauvegardeTagsMesure({
        idService: unUUID('2'),
        idMesure: 'RECENSEMENT.1',
        tags: ['Autre'],
      });

      const tags = await unDepot().tagsDesMesuresDuService(unUUID('1'));

      expect(tags).toHaveLength(1);
      expect(tags[0]).toBeInstanceOf(TagsMesure);
      expect(tags[0].donnees()).toEqual({
        idService: unUUID('1'),
        idMesure: 'RECENSEMENT.1',
        tags: ['Pentest'],
      });
    });
  });

  describe("sur demande de sauvegarde des tags d'une mesure", () => {
    it('persiste les tags', async () => {
      const tags = TagsMesure.hydrate({
        idService: unUUID('1'),
        idMesure: 'RECENSEMENT.1',
        tags: ['Backend'],
      });

      await unDepot().sauvegarde(tags);

      const tagsPersistes = await persistance.lisTagsMesuresDuService(
        unUUID('1')
      );
      expect(tagsPersistes).toEqual([
        {
          idService: unUUID('1'),
          idMesure: 'RECENSEMENT.1',
          tags: ['Backend'],
        },
      ]);
    });
  });
});
