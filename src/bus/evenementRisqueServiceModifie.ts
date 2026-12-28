import Service from '../modeles/service.js';
import { UUID } from '../typesBasiques.js';

class EvenementRisqueServiceModifie {
  readonly service: Service;
  readonly idUtilisateur: UUID;

  constructor({
    service,
    idUtilisateur,
  }: {
    service: Service;
    idUtilisateur: UUID;
  }) {
    if (!service) {
      throw new Error("Impossible d'instancier l'événement sans service");
    }
    if (!idUtilisateur) {
      throw new Error(
        "Impossible d'instancier l'événement sans ID d'utilisateur"
      );
    }
    this.service = service;
    this.idUtilisateur = idUtilisateur;
  }
}
export default EvenementRisqueServiceModifie;
