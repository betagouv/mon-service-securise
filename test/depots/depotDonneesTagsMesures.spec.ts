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
      await persistance.sauvegardeTagsMesures(unUUID('1'), [
        { idMesure: 'RECENSEMENT.1', tags: ['Pentest'] },
      ]);
      await persistance.sauvegardeTagsMesures(unUUID('2'), [
        { idMesure: 'RECENSEMENT.1', tags: ['Autre'] },
      ]);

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
      const tags = TagsMesure.hydrate(unUUID('1'), {
        idMesure: 'RECENSEMENT.1',
        tags: ['Backend'],
      });

      await unDepot().sauvegarde(unUUID('1'), [tags]);

      const tagsPersistes = await persistance.lisTagsMesuresDuService(
        unUUID('1')
      );
      expect(tagsPersistes).toEqual([
        { idMesure: 'RECENSEMENT.1', tags: ['Backend'] },
      ]);
    });

    it('persiste les tags de plusieurs mesures', async () => {
      await unDepot().sauvegarde(unUUID('1'), [
        TagsMesure.hydrate(unUUID('1'), {
          idMesure: 'RECENSEMENT.1',
          tags: ['Backend'],
        }),
        TagsMesure.hydrate(unUUID('1'), {
          idMesure: 'RECENSEMENT.2',
          tags: ['Frontend'],
        }),
      ]);

      const tagsPersistes = await persistance.lisTagsMesuresDuService(
        unUUID('1')
      );
      expect(tagsPersistes).toEqual([
        { idMesure: 'RECENSEMENT.1', tags: ['Backend'] },
        { idMesure: 'RECENSEMENT.2', tags: ['Frontend'] },
      ]);
    });

    it("remplace les tags d'une mesure déjà taguée", async () => {
      const tags = TagsMesure.hydrate(unUUID('1'), {
        idMesure: 'RECENSEMENT.1',
        tags: ['Backend'],
      });
      await unDepot().sauvegarde(unUUID('1'), [tags]);

      tags.applique(['Frontend']);
      await unDepot().sauvegarde(unUUID('1'), [tags]);

      const tagsPersistes = await persistance.lisTagsMesuresDuService(
        unUUID('1')
      );
      expect(tagsPersistes).toEqual([
        { idMesure: 'RECENSEMENT.1', tags: ['Frontend'] },
      ]);
    });
  });
});
