import Evenement from './evenement.js';
import { type UUID } from '../../typesBasiques.js';

export type ActionSurTagMesure = 'ajout' | 'retrait';

export type DonneesEvenementTagMesureModifie = {
  idService: UUID;
  idMesure: string;
  action: ActionSurTagMesure;
};

class EvenementTagMesureModifie extends Evenement {
  constructor(donnees: DonneesEvenementTagMesureModifie, options = {}) {
    const { date, adaptateurChiffrement } = Evenement.optionsParDefaut(options);

    Evenement.verifieProprietesRenseignees(donnees, [
      'idService',
      'idMesure',
      'action',
    ]);

    super(
      'TAG_MESURE_MODIFIE',
      {
        idService: adaptateurChiffrement.hacheSha256(donnees.idService),
        idMesure: adaptateurChiffrement.hacheSha256(donnees.idMesure),
        action: donnees.action,
      },
      date
    );
  }
}

export default EvenementTagMesureModifie;
