import type { StatutMesure } from '../../../modeles/modeleMesure';
import { formateDateCourte } from '../../../ui/formatDate';
import type { PrioriteMesure } from '../../../ui/types';
import { neutre, transitionEntre } from './badgesActivite';
import type {
  ActiviteDeMesure,
  ActivitePresentee,
  ReferentielsActivite,
} from './filActivite.types';

const ACCENTS_STATUTS: Record<StatutMesure, string> = {
  fait: 'green-emeraude',
  enCours: 'green-archipel',
  aLancer: 'blue-ecume',
  nonFait: 'purple-glycine',
};

const precisionResponsable = (retire?: string, ajoute?: string) => {
  if (ajoute) return `Responsable ajouté : ${ajoute}`;
  if (retire) return `Responsable retiré : ${retire}`;
  return 'Responsables modifiés';
};

export const presenteMesure = (
  { propriete, intitule, avant, apres }: ActiviteDeMesure,
  { statuts, priorites }: ReferentielsActivite
): ActivitePresentee => {
  const titre = intitule ?? 'Mesure supprimée depuis';

  switch (propriete) {
    case 'statut':
      return {
        titre,
        transition: transitionEntre(avant, apres, (statut) =>
          statut
            ? {
                label: statuts[statut as StatutMesure],
                accent: ACCENTS_STATUTS[statut as StatutMesure],
              }
            : neutre('À définir')
        ),
      };
    case 'priorite':
      return {
        titre,
        transition: transitionEntre(avant, apres, (priorite) =>
          neutre(
            priorite
              ? `Priorité ${priorites[priorite as PrioriteMesure].libelleCourt}`
              : 'Sans priorité'
          )
        ),
      };
    case 'echeance':
      return {
        titre,
        transition: transitionEntre(avant, apres, (echeance) =>
          neutre(
            echeance
              ? `Échéance ${formateDateCourte(echeance)}`
              : 'Sans échéance'
          )
        ),
      };
    case 'responsable':
      return { titre, precision: precisionResponsable(avant, apres) };
    case 'commentaire':
      return { titre, precision: 'Commentaire ajouté' };
  }
};
