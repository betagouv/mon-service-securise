import { labelsRole } from '../../../adminUtilisateurs/adminUtilisateurs.types';
import { neutre } from './badgesActivite';
import type {
  ActiviteDeContributeur,
  ActivitePresentee,
} from './filActivite.types';

export const presenteContributeur = ({
  contributeur,
  avant,
  apres,
}: ActiviteDeContributeur): ActivitePresentee => {
  const sujet = contributeur ?? 'Un contributeur';

  if (!avant)
    return {
      titre: contributeur
        ? `${contributeur} a été ajouté comme contributeur`
        : 'Un contributeur a été ajouté',
    };
  if (!apres) return { titre: `${sujet} a été retiré du service` };

  return {
    titre: contributeur
      ? `Droits de ${contributeur} modifiés`
      : "Droits d'un contributeur modifiés",
    transition: {
      avant: neutre(labelsRole[avant]),
      apres: neutre(labelsRole[apres]),
    },
  };
};
