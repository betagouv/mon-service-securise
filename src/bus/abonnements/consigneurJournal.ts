import {
  AdaptateurJournalMSS,
  EvenementJournal,
} from '../../adaptateurs/adaptateurJournalMSS.interface.js';

type Dependances = { adaptateurJournal: AdaptateurJournalMSS };

type Configuration<TEvenementBus, TDependances> = {
  gardes: Array<keyof TEvenementBus & string>;
  traduis: (
    evenement: TEvenementBus,
    dependances: TDependances
  ) => { toJSON(): EvenementJournal };
};

export class ConsigneurJournal<
  TEvenementBus,
  TDependances extends Dependances = Dependances,
> {
  constructor(
    private readonly configuration: Configuration<TEvenementBus, TDependances>
  ) {}

  consigne =
    (dependances: TDependances) => async (evenement: TEvenementBus) => {
      this.verifieLesGardes(evenement);

      await dependances.adaptateurJournal.consigneEvenement(
        this.configuration.traduis(evenement, dependances).toJSON()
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
