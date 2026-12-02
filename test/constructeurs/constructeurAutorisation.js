import { tousDroitsEnEcriture } from '../../src/modeles/autorisations/gestionDroits.js';
import { Autorisation } from '../../src/modeles/autorisations/autorisation.js';
import { unUUIDRandom } from './UUID.js';

class ConstructeurAutorisation {
  constructor() {
    this.donnees = {
      estProprietaire: false,
      id: unUUIDRandom(),
      idUtilisateur: '',
      idService: '',
      droits: {},
    };
  }

  avecId(id) {
    this.donnees.id = id;
    return this;
  }

  deProprietaire(idUtilisateur, idService) {
    this.donnees.estAdmin = false;
    this.donnees.estSuperviseur = false;
    this.donnees.estProprietaire = true;
    this.donnees.idUtilisateur = idUtilisateur;
    this.donnees.idService = idService;
    return this;
  }

  dAdmin(idUtilisateur, idService) {
    this.donnees.estAdmin = true;
    this.donnees.estSuperviseur = false;
    this.donnees.estProprietaire = true;
    this.donnees.idUtilisateur = idUtilisateur;
    this.donnees.idService = idService;
    return this;
  }

  deSuperviseur(idUtilisateur, idService) {
    this.donnees.estAdmin = false;
    this.donnees.estSuperviseur = true;
    this.donnees.estProprietaire = true;
    this.donnees.idUtilisateur = idUtilisateur;
    this.donnees.idService = idService;
    return this;
  }

  deContributeur(idUtilisateur, idService) {
    this.donnees.estAdmin = false;
    this.donnees.estSuperviseur = false;
    this.donnees.estProprietaire = false;
    this.donnees.idUtilisateur = idUtilisateur;
    this.donnees.idService = idService;
    return this;
  }

  avecDroits(droits) {
    this.donnees.droits = droits;
    return this;
  }

  avecDroitsAvantPerimetre(droitsAvantPerimetre) {
    this.donnees.droitsAvantPerimetre = droitsAvantPerimetre;
    return this;
  }

  avecTousDroitsEcriture() {
    this.donnees.droits = tousDroitsEnEcriture();
    return this;
  }

  construis() {
    if (this.donnees.estAdmin) {
      return Autorisation.NouvelleAutorisationAdmin(this.donnees);
    }
    if (this.donnees.estSuperviseur) {
      return Autorisation.NouvelleAutorisationSuperviseur(this.donnees);
    }
    return this.donnees.estProprietaire
      ? Autorisation.NouvelleAutorisationProprietaire(this.donnees)
      : Autorisation.NouvelleAutorisationContributeur(this.donnees);
  }
}

const uneAutorisation = () => new ConstructeurAutorisation();

export { uneAutorisation };
