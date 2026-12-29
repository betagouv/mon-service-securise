import type { Activite, ActivitesDuMois } from './filActivite.types';

const moisDe = (date: string) => {
  const mois = new Date(date).toLocaleDateString('fr-FR', {
    month: 'long',
    year: 'numeric',
  });
  return mois.charAt(0).toUpperCase() + mois.slice(1);
};

export const nombreEvenements = (nombre: number) =>
  `${nombre || 'Aucun'} ${nombre > 1 ? 'évènements' : 'évènement'}`;

export const separeSelonPeriode = (activites: Activite[], debut: Date) => {
  const debutDeJournee = new Date(debut).setHours(0, 0, 0, 0);
  const estDansLaPeriode = ({ date }: Activite) =>
    new Date(date).getTime() >= debutDeJournee;

  return {
    deLaPeriode: activites.filter(estDansLaPeriode),
    anterieures: activites.filter((activite) => !estDansLaPeriode(activite)),
  };
};

export const regroupeParMois = (activites: Activite[]): ActivitesDuMois[] => {
  const parMois = Map.groupBy(activites, ({ date }) => moisDe(date));
  return [...parMois].map(([mois, activitesDuMois]) => ({
    mois,
    activites: activitesDuMois,
  }));
};
