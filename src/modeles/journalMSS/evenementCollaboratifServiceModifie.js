import Evenement from './evenement.js';

class EvenementCollaboratifServiceModifie extends Evenement {
  constructor(donnees, options = {}) {
    const { date, adaptateurChiffrement } = Evenement.optionsParDefaut(options);

    Evenement.verifieProprietesRenseignees(donnees, [
      'idService',
      'autorisations',
    ]);

    super(
      'COLLABORATIF_SERVICE_MODIFIE',
      {
        idService: adaptateurChiffrement.hacheSha256(donnees.idService),
        ...(donnees.idUtilisateur && {
          idUtilisateur: adaptateurChiffrement.hacheSha256(
            donnees.idUtilisateur
          ),
        }),
        autorisations: donnees.autorisations.map((a) => ({
          idUtilisateur: adaptateurChiffrement.hacheSha256(a.idUtilisateur),
          droit: a.droit,
        })),
      },
      date
    );
  }
}

export { EvenementCollaboratifServiceModifie };
