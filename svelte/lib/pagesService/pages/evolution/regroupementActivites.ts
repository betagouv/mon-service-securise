import type { Activite } from './filActivite.types';

export type ActivitesDuMois = { mois: string; activites: Activite[] };

const moisDe = (date: string) => {
  const mois = new Date(date).toLocaleDateString('fr-FR', {
    month: 'long',
    year: 'numeric',
  });
  return mois.charAt(0).toUpperCase() + mois.slice(1);
};

export const activitesDepuis = (activites: Activite[], debut: Date) => {
  const debutDeJournee = new Date(debut).setHours(0, 0, 0, 0);
  return activites.filter(
    ({ date }) => new Date(date).getTime() >= debutDeJournee
  );
};

export const regroupeParMois = (activites: Activite[]): ActivitesDuMois[] => {
  const parMois = Map.groupBy(activites, ({ date }) => moisDe(date));
  return [...parMois].map(([mois, activitesDuMois]) => ({
    mois,
    activites: activitesDuMois,
  }));
};
