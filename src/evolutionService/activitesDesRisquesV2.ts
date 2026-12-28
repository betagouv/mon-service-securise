import { EvenementJournal } from '../adaptateurs/adaptateurJournalMSS.interface.js';
import { Gravite } from '../moteurRisques/v2/graviteObjectifsVises.js';
import { Vraisemblance } from '../moteurRisques/v2/vraisemblance/vraisemblance.types.js';
import { activitesDesRisques } from './activitesDesRisques.js';
import { ChangementDeRisque } from './serviceFilActivite.types.js';

type RisqueGeneral = {
  id: string;
  desactive: boolean;
  valeurGraviteCalculee: Gravite;
  valeurGraviteSurchargee: Gravite | null;
};

type RisqueSpecifique = {
  id: string;
  valeurGravite: Gravite;
  valeurVraisemblance: Vraisemblance;
};

const changementsDuRisqueGeneral = (
  apres: RisqueGeneral,
  avant?: RisqueGeneral
): ChangementDeRisque[] => {
  const changements: ChangementDeRisque[] = [];

  const etaitDesactive = avant?.desactive ?? false;
  if (etaitDesactive !== apres.desactive)
    changements.push({
      changement: apres.desactive ? 'desactivation' : 'reactivation',
    });

  const surchargeAvant = avant?.valeurGraviteSurchargee ?? null;
  if (surchargeAvant !== apres.valeurGraviteSurchargee)
    changements.push({
      changement: 'gravite',
      avant: surchargeAvant ?? apres.valeurGraviteCalculee,
      apres: apres.valeurGraviteSurchargee ?? apres.valeurGraviteCalculee,
    });

  return changements;
};

const changementsDuRisqueSpecifique = (
  apres: RisqueSpecifique,
  avant: RisqueSpecifique
): ChangementDeRisque[] => {
  const changements: ChangementDeRisque[] = [];

  if (avant.valeurGravite !== apres.valeurGravite)
    changements.push({
      changement: 'gravite',
      avant: avant.valeurGravite,
      apres: apres.valeurGravite,
    });

  if (avant.valeurVraisemblance !== apres.valeurVraisemblance)
    changements.push({
      changement: 'vraisemblance',
      avant: avant.valeurVraisemblance,
      apres: apres.valeurVraisemblance,
    });

  return changements;
};

export const activitesDesRisquesV2 = (
  evenements: EvenementJournal[],
  nomsParIdHache: Map<string, string>,
  intitulesParId: Map<string, string>
) =>
  activitesDesRisques<RisqueGeneral, RisqueSpecifique>(
    evenements,
    {
      general: changementsDuRisqueGeneral,
      specifique: changementsDuRisqueSpecifique,
    },
    nomsParIdHache,
    intitulesParId
  );
