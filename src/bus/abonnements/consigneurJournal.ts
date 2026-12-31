import {
  AdaptateurJournalMSS,
  EvenementJournal,
} from '../../adaptateurs/adaptateurJournalMSS.interface.js';

type Dependances = { adaptateurJournal: AdaptateurJournalMSS };

type Configuration<TEvenementBus> = {
  gardes: Array<keyof TEvenementBus & string>;
  traduis: (evenement: TEvenementBus) => { toJSON(): EvenementJournal };
};

export class ConsigneurJournal<TEvenementBus> {
  constructor(private readonly configuration: Configuration<TEvenementBus>) {}

  consigne =
    ({ adaptateurJournal }: Dependances) =>
    async (evenement: TEvenementBus) => {
      this.verifieLesGardes(evenement);

      await adaptateurJournal.consigneEvenement(
        this.configuration.traduis(evenement).toJSON()
      );
    };

  private verifieLesGardes(evenement: TEvenementBus) {
    this.configuration.gardes.forEach((propriete) => {
      const valeur = evenement[propriete];
      if (valeur === undefined || valeur === null)
        throw new Error(
          `Impossible de consigner dans le journal MSS sans avoir \`${propriete}\`.`
        );
    });
  }
}
