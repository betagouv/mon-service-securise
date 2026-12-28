import { EvenementJournal } from '../adaptateurs/adaptateurJournalMSS.interface.js';
import Service from '../modeles/service.js';
import {
  IdNiveauGravite,
  IdRisque,
  IdVraisemblanceRisque,
} from '../referentiel.types.js';
import { activitesDesRisques } from './activitesDesRisques.js';
import { ChangementDeRisque } from './serviceFilActivite.types.js';

type RisqueV1 = {
  id: string;
  niveauGravite?: IdNiveauGravite | '';
  niveauVraisemblance?: IdVraisemblanceRisque | '';
};

const changementsDesNiveaux = (
  apres: RisqueV1,
  avant?: RisqueV1
): ChangementDeRisque[] => {
  const changements: ChangementDeRisque[] = [];

  const graviteAvant = avant?.niveauGravite || undefined;
  const graviteApres = apres.niveauGravite || undefined;
  if (graviteAvant !== graviteApres)
    changements.push({
      changement: 'gravite',
      avant: graviteAvant,
      apres: graviteApres,
    });

  const vraisemblanceAvant = avant?.niveauVraisemblance || undefined;
  const vraisemblanceApres = apres.niveauVraisemblance || undefined;
  if (vraisemblanceAvant !== vraisemblanceApres)
    changements.push({
      changement: 'vraisemblance',
      avant: vraisemblanceAvant,
      apres: vraisemblanceApres,
    });

  return changements;
};

export const activitesDesRisquesV1 = (
  evenements: EvenementJournal[],
  nomsParIdHache: Map<string, string>,
  intitulesParId: Map<string, string>
) =>
  activitesDesRisques<RisqueV1, RisqueV1>(
    evenements,
    { general: changementsDesNiveaux, specifique: changementsDesNiveaux },
    nomsParIdHache,
    intitulesParId
  );

export const intitulesDesRisquesV1 = ({ referentiel, risques }: Service) =>
  new Map<string, string>([
    ...referentiel
      .identifiantsRisques()
      .map(
        (id) => [id, referentiel.descriptionRisque(id as IdRisque)] as const
      ),
    ...risques.risquesSpecifiques
      .tous()
      .map(({ id, intitule }) => [id, intitule] as const),
  ]);
