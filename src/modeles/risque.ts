import InformationsService from './informationsService.js';
import {
  ErreurNiveauGraviteInconnu,
  ErreurNiveauVraisemblanceInconnu,
} from '../erreurs.js';
import { TousReferentiels } from '../referentiel.interface.js';
import { creeReferentielVide } from '../referentiel.js';
import {
  IdNiveauGravite,
  IdVraisemblanceRisque,
} from '../referentiel.types.js';

export type DonneesRisque = {
  id: string;
  niveauGravite: string;
  niveauVraisemblance: IdVraisemblanceRisque;
  commentaire?: string;
};

const valideNiveauGravite = (
  idNiveau: string,
  referentiel: TousReferentiels
) => {
  const identifiantsNiveauxGravite = referentiel.identifiantsNiveauxGravite();
  if (idNiveau && !identifiantsNiveauxGravite.includes(idNiveau)) {
    throw new ErreurNiveauGraviteInconnu(
      `Le niveau de gravité "${idNiveau}" n'est pas répertorié`
    );
  }
};

class Risque extends InformationsService {
  readonly id!: string;
  readonly niveauGravite!: IdNiveauGravite;
  readonly niveauVraisemblance!: IdVraisemblanceRisque;
  readonly commentaire?: string;
  readonly referentiel: TousReferentiels;

  constructor(
    donneesRisque: Partial<DonneesRisque> = {},
    referentiel: TousReferentiels = creeReferentielVide()
  ) {
    super({
      proprietesAtomiquesRequises: [
        'id',
        'niveauGravite',
        'niveauVraisemblance',
      ],
      proprietesAtomiquesFacultatives: ['commentaire'],
    });

    this.renseigneProprietes(donneesRisque);
    valideNiveauGravite(this.niveauGravite, referentiel);
    this.referentiel = referentiel;
  }

  niveauRisque() {
    if (!this.niveauVraisemblance || !this.niveauGravite) {
      return Risque.NIVEAU_RISQUE_INDETERMINABLE;
    }
    return this.referentiel.niveauRisque(
      this.niveauVraisemblance,
      this.niveauGravite
    );
  }

  static valide(
    { niveauVraisemblance }: { niveauVraisemblance?: string },
    referentiel: TousReferentiels
  ) {
    const identifiantsNiveauxVraisemblance =
      referentiel.identifiantsNiveauxVraisemblance();
    if (
      niveauVraisemblance &&
      !identifiantsNiveauxVraisemblance.includes(niveauVraisemblance)
    ) {
      throw new ErreurNiveauVraisemblanceInconnu(
        `Le niveau de vraisemblance "${niveauVraisemblance}" n'est pas répertorié`
      );
    }
  }

  static NIVEAU_RISQUE_INDETERMINABLE = 'indeterminable';
}

export default Risque;
