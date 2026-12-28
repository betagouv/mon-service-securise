import EvenementRisqueServiceModifie from '../../src/bus/evenementRisqueServiceModifie.js';
import { unService } from '../constructeurs/constructeurService.js';
import { unUUID } from '../constructeurs/UUID.ts';

describe("L'événement `risqueServiceModifie", () => {
  it("lève une exception s'il est instancié sans service", () => {
    expect(
      () =>
        new EvenementRisqueServiceModifie({
          // @ts-expect-error on teste justement qu'une erreur est lancée si vide
          service: null,
          idUtilisateur: unUUID('U'),
        })
    ).toThrow(Error);
  });

  it("lève une exception s'il est instancié sans ID d'utilisateur", () => {
    expect(
      () =>
        new EvenementRisqueServiceModifie({
          service: unService().construis(),
          // @ts-expect-error on teste justement qu'une erreur est lancée si vide
          idUtilisateur: null,
        })
    ).toThrow("Impossible d'instancier l'événement sans ID d'utilisateur");
  });
});
