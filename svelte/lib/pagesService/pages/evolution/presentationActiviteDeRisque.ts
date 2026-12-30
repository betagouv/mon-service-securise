import {
  mappingNiveauGravite,
  mappingNiveauVraisemblance,
} from '../../../risquesV2/kit/kit';
import { transitionEntre } from './badgesActivite';
import type {
  ActiviteDeRisque,
  ActivitePresentee,
  NiveauV1OuV2,
  ReferentielsActivite,
} from './filActivite.types';

export const presenteRisque = (
  activite: ActiviteDeRisque,
  { gravites, vraisemblances }: ReferentielsActivite
): ActivitePresentee => {
  const risque = activite.intitule
    ? `Risque « ${activite.intitule} »`
    : 'Risque';

  const reevaluation = (
    critere: 'Gravité' | 'Vraisemblance',
    { avant, apres }: { avant?: NiveauV1OuV2; apres?: NiveauV1OuV2 },
    libelleDe: (niveau: NiveauV1OuV2) => string | undefined
  ): ActivitePresentee => ({
    titre: `${risque} ${avant === undefined ? 'évalué' : 'réévalué'}`,
    transition: transitionEntre(avant, apres, (niveau) => ({
      label: `${critere} : ${(niveau && libelleDe(niveau)) ?? 'à définir'}`,
      accent: 'purple-glycine',
    })),
  });

  switch (activite.changement) {
    case 'ajout':
      return { titre: `${risque} ajouté` };
    case 'suppression':
      return { titre: `${risque} supprimé` };
    case 'desactivation':
      return { titre: `${risque} désactivé` };
    case 'reactivation':
      return { titre: `${risque} réactivé` };
    case 'gravite':
      return reevaluation('Gravité', activite, (niveau) =>
        typeof niveau === 'number'
          ? mappingNiveauGravite[niveau]
          : gravites[niveau]?.description
      );
    case 'vraisemblance':
      return reevaluation('Vraisemblance', activite, (niveau) =>
        typeof niveau === 'number'
          ? mappingNiveauVraisemblance[niveau]
          : vraisemblances[niveau]?.libelle
      );
  }
};
