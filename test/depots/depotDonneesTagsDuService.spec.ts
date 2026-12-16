import { DepotDonneesTagsDuService } from '../../src/depots/depotDonneesTagsDuService.ts';
import { AdaptateurPersistanceMemoireTS } from '../../src/adaptateurs/adaptateurPersistanceMemoireTS.ts';
import { PersistanceTS } from '../../src/adaptateurs/persistanceTS.interface.ts';
import { TagsDuService } from '../../src/modeles/tagsDuService.ts';
import { unUUID } from '../constructeurs/UUID.ts';

describe('Le dépôt de données des tags des services', () => {
  let persistance: PersistanceTS;

  beforeEach(() => {
    persistance = new AdaptateurPersistanceMemoireTS();
  });

  const unDepot = () => new DepotDonneesTagsDuService({ persistance });

  describe("sur demande des tags d'un service", () => {
    it('renvoie les tags de ses mesures', async () => {
      await persistance.sauvegardeTagsDesServices([
        {
          idService: unUUID('1'),
          mesures: [{ idMesure: 'RECENSEMENT.1', tags: ['Pentest'] }],
        },
      ]);

      const tags = await unDepot().lis(unUUID('1'));

      expect(tags).toBeInstanceOf(TagsDuService);
      expect(tags.donnees()).toEqual({
        idService: unUUID('1'),
        mesures: [{ idMesure: 'RECENSEMENT.1', tags: ['Pentest'] }],
      });
    });

    it("renvoie des tags vides si aucune mesure du service n'est taguée", async () => {
      const tags = await unDepot().lis(unUUID('1'));

      expect(tags.donnees()).toEqual({ idService: unUUID('1'), mesures: [] });
    });
  });

  describe('sur demande des tags de plusieurs services', () => {
    it('renvoie les tags de chacun des services demandés, et seulement ceux-là', async () => {
      await persistance.sauvegardeTagsDesServices([
        {
          idService: unUUID('1'),
          mesures: [{ idMesure: 'RECENSEMENT.1', tags: ['Pentest'] }],
        },
        {
          idService: unUUID('2'),
          mesures: [{ idMesure: 'RECENSEMENT.1', tags: ['API'] }],
        },
        {
          idService: unUUID('3'),
          mesures: [{ idMesure: 'RECENSEMENT.1', tags: ['Autre'] }],
        },
      ]);

      const tags = await unDepot().lisPlusieurs([unUUID('1'), unUUID('2')]);

      expect(tags.map((t) => t.donnees())).toEqual([
        {
          idService: unUUID('1'),
          mesures: [{ idMesure: 'RECENSEMENT.1', tags: ['Pentest'] }],
        },
        {
          idService: unUUID('2'),
          mesures: [{ idMesure: 'RECENSEMENT.1', tags: ['API'] }],
        },
      ]);
    });

    it("renvoie des tags vides pour un service dont aucune mesure n'est taguée", async () => {
      const tags = await unDepot().lisPlusieurs([unUUID('1')]);

      expect(tags.map((t) => t.donnees())).toEqual([
        { idService: unUUID('1'), mesures: [] },
      ]);
    });
  });

  describe('sur demande de sauvegarde', () => {
    it('persiste les tags de plusieurs services en une fois', async () => {
      const service1 = TagsDuService.hydrate(unUUID('1'), []);
      service1.applique('RECENSEMENT.1', ['Pentest']);
      const service2 = TagsDuService.hydrate(unUUID('2'), []);
      service2.applique('RECENSEMENT.2', ['API']);

      await unDepot().sauvegarde([service1, service2]);

      const persistes = await persistance.lisTagsDesServices([
        unUUID('1'),
        unUUID('2'),
      ]);
      expect(persistes).toEqual([
        {
          idService: unUUID('1'),
          mesures: [{ idMesure: 'RECENSEMENT.1', tags: ['Pentest'] }],
        },
        {
          idService: unUUID('2'),
          mesures: [{ idMesure: 'RECENSEMENT.2', tags: ['API'] }],
        },
      ]);
    });
  });
});
