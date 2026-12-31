import Regle from '../../../src/modeles/profils/regle.js';
import Regles from '../../../src/modeles/profils/regles.js';

describe('Les règles', () => {
  it('savent si elles sont vides', () => {
    expect(new Regles([]).sontVides()).toBe(true);
  });

  it('peuvent renvoyer une liste de toutes les règles', () => {
    expect(new Regles([{ presence: ['achat'] }]).toutes()).toEqual([
      new Regle({ presence: ['achat'] }),
    ]);
  });
});
