import type {
  Activite,
  ActiviteHomologation,
  ActivitePresentee,
  CategorieActivite,
  ReferentielsActivite,
} from './filActivite.types';
import { presenteContributeur } from './presentationActiviteDeContributeur';
import { presenteDescription } from './presentationActiviteDeDescription';
import { presenteMesure } from './presentationActiviteDeMesure';
import { presenteRisque } from './presentationActiviteDeRisque';

export const LIBELLES_CATEGORIES: Record<CategorieActivite, string> = {
  mesures: 'Mesures',
  risques: 'Risques',
  homologation: 'Homologation',
  contributeurs: 'Contributeurs',
  description: 'Service',
};

const presenteHomologation = ({
  refusee,
}: ActiviteHomologation): ActivitePresentee => ({
  titre: refusee ? 'Homologation refusée' : 'Service homologué',
});

export const presenteActivite = (
  activite: Activite,
  referentiels: ReferentielsActivite
): ActivitePresentee => {
  switch (activite.categorie) {
    case 'mesures':
      return presenteMesure(activite, referentiels);
    case 'homologation':
      return presenteHomologation(activite);
    case 'contributeurs':
      return presenteContributeur(activite);
    case 'risques':
      return presenteRisque(activite, referentiels);
    case 'description':
      return presenteDescription(activite);
  }
};

export const resumeChangements = (changements: Activite[]) => {
  const mois = new Date(changements[0].date).toLocaleDateString('fr-FR', {
    month: 'long',
  });
  const resume = `${changements.length} changements en ${mois}`;

  const auteurs = changements.map(({ auteur }) => auteur);
  if (auteurs.includes(undefined)) return resume;

  const nombreAuteurs = new Set(auteurs).size;
  return `${resume} · ${nombreAuteurs} ${nombreAuteurs > 1 ? 'contributeurs' : 'contributeur'}`;
};
