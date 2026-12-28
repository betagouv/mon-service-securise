import EvenementCompletudeServiceModifiee from '../../modeles/journalMSS/evenementCompletudeServiceModifiee.js';

const leveException = (raison) => {
  throw new Error(
    `Impossible de consigner la complétude dans le journal MSS sans avoir le ${raison} en paramètre.`
  );
};

function consigneCompletudeDansJournal({ adaptateurJournal }) {
  return async (evenement) => {
    const { service, utilisateur } = evenement;

    if (!service) leveException('service');

    const completude = new EvenementCompletudeServiceModifiee({
      service,
      idUtilisateur: utilisateur?.id,
    });

    await adaptateurJournal.consigneEvenement(completude.toJSON());
  };
}

export { consigneCompletudeDansJournal };
