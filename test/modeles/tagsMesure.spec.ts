import { unUUID } from '../constructeurs/UUID.ts';
import { TagsMesure } from '../../src/modeles/tagsMesure.ts';

describe("Les tags d'une mesure", () => {
  it('sont liés à un service, et une mesure', () => {
    const tags = TagsMesure.hydrate({
      idService: unUUID('S'),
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
    const tags = TagsMesure.hydrate({
      idService: unUUID('S'),
      idMesure: 'RECENSEMENT.1',
      tags: ['Pentest', 'API'],
    });

    tags.applique(['Backend']);

    expect(tags.donnees().tags).toEqual(['Backend']);
  });
});
