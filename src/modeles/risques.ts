import InformationsService from './informationsService.js';
import RisquesGeneraux, { DonneesRisquesGeneraux } from './risquesGeneraux.js';
import RisquesSpecifiques, {
  DonneesRisquesSpecifiques,
} from './risquesSpecifiques.js';
import { creeReferentielVide } from '../referentiel.js';
import { Referentiel } from '../referentiel.interface.js';
import { IdRisque } from '../referentiel.types.js';

export type DonneesRisques = DonneesRisquesGeneraux & DonneesRisquesSpecifiques;

class Risques extends InformationsService {
  readonly risquesGeneraux!: RisquesGeneraux;
  readonly risquesSpecifiques!: RisquesSpecifiques;
  private readonly referentiel: Referentiel;

  constructor(
    donnees: Partial<DonneesRisques> = {},
    referentiel: Referentiel = creeReferentielVide()
  ) {
    super({
      listesAgregats: {
        // @ts-expect-error On devrait rendre générique le `ConstructeurAgregat`
        risquesGeneraux: RisquesGeneraux,
        // @ts-expect-error On devrait rendre générique le `ConstructeurAgregat`
        risquesSpecifiques: RisquesSpecifiques,
      },
    });

    this.renseigneProprietes(donnees, referentiel);
    this.referentiel = referentiel;
  }

  intitulesParId() {
    return new Map<string, string>([
      ...this.referentiel
        .identifiantsRisques()
        .map(
          (id) =>
            [id, this.referentiel.descriptionRisque(id as IdRisque)] as const
        ),
      ...this.risquesSpecifiques
        .tous()
        .map(({ id, intitule }) => [id, intitule] as const),
    ]);
  }
}

export default Risques;
