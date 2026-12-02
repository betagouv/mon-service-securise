import { fabrique } from '../../../src/modeles/autorisations/fabriqueAutorisation.js';
import { unUUID } from '../../constructeurs/UUID.js';

describe("La fabrique d'autorisation", () => {
  it('fabrique une autorisation de superviseur', () => {
    const autorisation = fabrique({
      id: unUUID('a'),
      idService: unUUID('s'),
      idUtilisateur: unUUID('u'),
      estProprietaire: true,
      estSuperviseur: true,
      droits: {},
    });

    expect(autorisation.estUnSuperviseur()).toBe(true);
    expect(autorisation.resumeNiveauDroit()).toBe('SUPERVISEUR');
  });

  it("conserve les droits d'avant périmètre d'une autorisation d'admin", () => {
    const droitsAvantPerimetre = {
      estProprietaire: false,
      droits: { DECRIRE: 1 as const },
    };

    const autorisation = fabrique({
      id: unUUID('a'),
      idService: unUUID('s'),
      idUtilisateur: unUUID('u'),
      estProprietaire: true,
      estAdmin: true,
      droits: {},
      droitsAvantPerimetre,
    });

    expect(autorisation.droitsAvantPerimetre).toEqual(droitsAvantPerimetre);
  });
});
