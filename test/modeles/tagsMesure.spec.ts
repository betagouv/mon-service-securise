import { unUUID } from '../constructeurs/UUID.ts';
import { TagsMesure } from '../../src/modeles/tagsMesure.ts';

describe("Les tags d'une mesure", () => {
  it('sont liés à un service, et une mesure', () => {
    const tags = TagsMesure.hydrate(unUUID('S'), {
      idMesure: 'RECENSEMENT.1',
      tags: ['Pentest', 'API'],
    });

    expect(tags.donnees()).toEqual({
      idService: unUUID('S'),
      idMesure: 'RECENSEMENT.1',
      tags: ['Pentest', 'API'],
    });
  });

  it('savent remplacer leur contenu par un autre', () => {
    const tags = TagsMesure.hydrate(unUUID('S'), {
      idMesure: 'RECENSEMENT.1',
      tags: ['Pentest', 'API'],
    });

    tags.applique(['Backend']);

    expect(tags.donnees().tags).toEqual(['Backend']);
  });

  it('savent supprimer un tag', () => {
    const tags = TagsMesure.hydrate(unUUID('S'), {
      idMesure: 'RECENSEMENT.1',
      tags: ['Pentest', 'API'],
    });

    tags.supprime('API');

    expect(tags.donnees().tags).toEqual(['Pentest']);
  });

  it('savent renommer un tag', () => {
    const tags = TagsMesure.hydrate(unUUID('S'), {
      idMesure: 'RECENSEMENT.1',
      tags: ['Pentest', 'API'],
    });

    tags.renomme('API', 'GraphQL');

    expect(tags.donnees().tags).toEqual(['Pentest', 'GraphQL']);
  });

  it('savent renommer sans laisser de doublons', () => {
    const tags = TagsMesure.hydrate(unUUID('S'), {
      idMesure: 'RECENSEMENT.1',
      tags: ['Pentest', 'API'],
    });

    tags.renomme('API', 'Pentest');

    expect(tags.donnees().tags).toEqual(['Pentest']);
  });
});
