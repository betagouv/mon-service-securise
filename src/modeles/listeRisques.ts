import ElementsConstructibles from './elementsConstructibles.js';
import { ErreurRisqueInconnu } from '../erreurs.js';
import Risque from './risque.js';

class ListeRisques<T extends Risque> extends ElementsConstructibles<T> {
  ajouteRisque(risque: T) {
    this.items.push(risque);
  }

  supprimeRisque(idRisque: string) {
    this.items = this.items.filter((r) => r.id !== idRisque);
  }

  trouveIndex(idRisque: string) {
    const index = this.items.findIndex((r) => r.id === idRisque);
    if (index === -1)
      throw new ErreurRisqueInconnu(`Le risque "${idRisque}" est introuvable.`);
    return index;
  }

  trouveParId(idRisque: string) {
    return this.items[this.trouveIndex(idRisque)];
  }

  metsAJourRisque(risque: T) {
    const index = this.trouveIndex(risque.id);
    this.items[index] = risque;
  }
}

export default ListeRisques;
