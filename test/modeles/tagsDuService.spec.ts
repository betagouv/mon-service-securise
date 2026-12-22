import { unUUID } from '../constructeurs/UUID.ts';
import { TagsDuService } from '../../src/modeles/tagsDuService.ts';

describe("Les tags des mesures d'un service", () => {
  const tagsDuService = () =>
    TagsDuService.hydrate(unUUID('S'), [
      { idMesure: 'RECENSEMENT.1', tags: ['Pentest', 'API'] },
      { idMesure: 'RECENSEMENT.2', tags: ['API'] },
    ]);

  it('sont identifiés par le service', () => {
    expect(tagsDuService().idService).toBe(unUUID('S'));
  });

  it('exposent leurs données, mesure par mesure', () => {
    expect(tagsDuService().donnees()).toEqual({
      idService: unUUID('S'),
      mesures: [
        { idMesure: 'RECENSEMENT.1', tags: ['Pentest', 'API'] },
        { idMesure: 'RECENSEMENT.2', tags: ['API'] },
      ],
    });
  });

  describe("sur l'application de tags à une mesure", () => {
    it('remplacent les tags de la mesure', () => {
      const tags = tagsDuService();

      tags.applique('RECENSEMENT.1', ['Backend']);

      expect(tags.donnees().mesures).toContainEqual({
        idMesure: 'RECENSEMENT.1',
        tags: ['Backend'],
      });
    });

    it("ajoutent la mesure si elle n'avait pas encore de tags", () => {
      const tags = tagsDuService();

      tags.applique('RECENSEMENT.3', ['Backend']);

      expect(tags.donnees().mesures).toContainEqual({
        idMesure: 'RECENSEMENT.3',
        tags: ['Backend'],
      });
    });

    it('renvoient les tags réellement ajoutés et retirés', () => {
      const changements = tagsDuService().applique('RECENSEMENT.1', [
        'API',
        'Backend',
      ]);

      expect(changements).toEqual({
        ajoutes: ['Backend'],
        retires: ['Pentest'],
      });
    });

    it('ne laissent pas de doublons', () => {
      const tags = tagsDuService();

      tags.applique('RECENSEMENT.1', ['Backend', 'Backend']);

      expect(tags.donnees().mesures).toContainEqual({
        idMesure: 'RECENSEMENT.1',
        tags: ['Backend'],
      });
    });
  });

  describe("sur la modification des tags d'une mesure", () => {
    it('ajoutent les tags demandés en conservant les autres', () => {
      const tags = tagsDuService();

      tags.modifie('RECENSEMENT.2', { ajoutes: ['Backend'], retires: [] });

      expect(tags.donnees().mesures).toContainEqual({
        idMesure: 'RECENSEMENT.2',
        tags: ['API', 'Backend'],
      });
    });

    it('retirent les tags demandés en conservant les autres', () => {
      const tags = tagsDuService();

      tags.modifie('RECENSEMENT.1', { ajoutes: [], retires: ['Pentest'] });

      expect(tags.donnees().mesures).toContainEqual({
        idMesure: 'RECENSEMENT.1',
        tags: ['API'],
      });
    });

    it("ajoutent la mesure si elle n'avait pas encore de tags", () => {
      const tags = tagsDuService();

      tags.modifie('RECENSEMENT.3', { ajoutes: ['Backend'], retires: [] });

      expect(tags.donnees().mesures).toContainEqual({
        idMesure: 'RECENSEMENT.3',
        tags: ['Backend'],
      });
    });

    it('ne renvoient que les tags réellement ajoutés et retirés', () => {
      const changements = tagsDuService().modifie('RECENSEMENT.2', {
        ajoutes: ['API', 'Backend'],
        retires: ['Pentest'],
      });

      expect(changements).toEqual({ ajoutes: ['Backend'], retires: [] });
    });

    it('ne dupliquent pas un tag que la mesure porte déjà', () => {
      const tags = tagsDuService();

      tags.modifie('RECENSEMENT.2', { ajoutes: ['API'], retires: [] });

      expect(tags.donnees().mesures).toContainEqual({
        idMesure: 'RECENSEMENT.2',
        tags: ['API'],
      });
    });
  });

  it('savent dire si une de leurs mesures porte un tag', () => {
    expect(tagsDuService().possede('API')).toBe(true);
    expect(tagsDuService().possede('Backend')).toBe(false);
  });

  it('savent supprimer un tag de toutes les mesures', () => {
    const tags = tagsDuService();

    tags.supprime('API');

    expect(tags.donnees().mesures).toEqual([
      { idMesure: 'RECENSEMENT.1', tags: ['Pentest'] },
      { idMesure: 'RECENSEMENT.2', tags: [] },
    ]);
  });

  it('renvoient les mesures dont un tag a été supprimé', () => {
    const changements = tagsDuService().supprime('Pentest');

    expect(changements).toEqual([
      { idMesure: 'RECENSEMENT.1', ajoutes: [], retires: ['Pentest'] },
    ]);
  });

  it('savent renommer un tag dans toutes les mesures', () => {
    const tags = tagsDuService();

    tags.renomme('API', 'GraphQL');

    expect(tags.donnees().mesures).toEqual([
      { idMesure: 'RECENSEMENT.1', tags: ['Pentest', 'GraphQL'] },
      { idMesure: 'RECENSEMENT.2', tags: ['GraphQL'] },
    ]);
  });

  it('savent renommer sans laisser de doublons', () => {
    const tags = tagsDuService();

    tags.renomme('API', 'Pentest');

    expect(tags.donnees().mesures).toEqual([
      { idMesure: 'RECENSEMENT.1', tags: ['Pentest'] },
      { idMesure: 'RECENSEMENT.2', tags: ['Pentest'] },
    ]);
  });
});
