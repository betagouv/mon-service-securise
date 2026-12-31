import PartiesPrenantes from '../../../src/modeles/partiesPrenantes/partiesPrenantes.js';

describe('Les parties prenantes', () => {
  it('savent se décrire en JSON', () => {
    const partiesPrenantes = new PartiesPrenantes({
      partiesPrenantes: [{ type: 'Hebergement', nom: 'hébergeur' }],
    });

    expect(partiesPrenantes.toJSON()).toEqual([
      { type: 'Hebergement', nom: 'hébergeur' },
    ]);
  });
});
