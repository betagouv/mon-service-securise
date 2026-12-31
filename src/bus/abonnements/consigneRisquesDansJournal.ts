import EvenementRisquesServiceModifies from '../../modeles/journalMSS/evenementRisquesServiceModifies.js';

function consigneRisquesDansJournal({ adaptateurJournal }) {
  return async (evenement) => {
    const { service, idUtilisateur } = evenement;
    if (!service)
      throw new Error(
        `Impossible de consigner les risques dans le journal MSS sans avoir le service en paramètre.`
      );

    const risques = new EvenementRisquesServiceModifies({
      service,
      idUtilisateur,
    });
    await adaptateurJournal.consigneEvenement(risques.toJSON());
  };
}

export { consigneRisquesDansJournal };
