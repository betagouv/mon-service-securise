import { Role } from '../modeles/autorisations/autorisation.js';
import { UUID } from '../typesBasiques.js';

export type AutorisationModifiee = {
  idUtilisateur: UUID;
  droit: Role;
};

export class EvenementAutorisationsServiceModifiees {
  public readonly idService: UUID;
  public readonly idActeur?: UUID;
  public readonly autorisations: AutorisationModifiee[];

  constructor({
    idService,
    idActeur,
    autorisations,
  }: {
    idService: UUID;
    idActeur?: UUID;
    autorisations: AutorisationModifiee[];
  }) {
    if (!idService)
      throw Error("Impossible d'instancier l'événement sans ID de service");
    if (!autorisations || autorisations.length === 0)
      throw Error("Impossible d'instancier l'événement sans autorisations");

    this.idService = idService;
    this.idActeur = idActeur;
    this.autorisations = autorisations;
  }
}
