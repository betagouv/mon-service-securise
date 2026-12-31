import { EvenementCollaboratifServiceModifie } from '../../modeles/journalMSS/evenementCollaboratifServiceModifie.js';

const leveException = (raison) => {
  throw new Error(
    `Impossible de consigner des autorisations modifées dans le journal MSS sans avoir ${raison} en paramètre.`
  );
};

function consigneAutorisationsModifieesDansJournal({ adaptateurJournal }) {
  return async ({ idService, idActeur, autorisations }) => {
    if (!idService) leveException("l'ID du service");
    if (!autorisations) leveException('les autorisations');

    const collaboratifServiceModifie = new EvenementCollaboratifServiceModifie({
      idService,
      idUtilisateur: idActeur,
      autorisations,
    });

    await adaptateurJournal.consigneEvenement(
      collaboratifServiceModifie.toJSON()
    );
  };
}

export { consigneAutorisationsModifieesDansJournal };
