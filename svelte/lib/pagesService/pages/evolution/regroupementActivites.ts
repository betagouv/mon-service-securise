import type {
  Activite,
  ActivitesGroupees,
  EvenementsDuMois,
} from './filActivite.types';

const moisDe = (date: string) => {
  const mois = new Date(date).toLocaleDateString('fr-FR', {
    month: 'long',
    year: 'numeric',
  });
  return mois.charAt(0).toUpperCase() + mois.slice(1);
};

export const nombreEvenements = (nombre: number) =>
  `${nombre || 'Aucun'} ${nombre > 1 ? 'évènements' : 'évènement'}`;

export const debutDuMois = (date: string) => {
  const jour = new Date(date);
  return new Date(jour.getFullYear(), jour.getMonth(), 1);
};

export const separeSelonPeriode = (activites: Activite[], debut: Date) => {
  const debutDeJournee = new Date(debut).setHours(0, 0, 0, 0);
  const estDansLaPeriode = ({ date }: Activite) =>
    new Date(date).getTime() >= debutDeJournee;

  return {
    deLaPeriode: activites.filter(estDansLaPeriode),
    anterieures: activites.filter((activite) => !estDansLaPeriode(activite)),
  };
};

const regroupeParMesure = (activites: Activite[]): ActivitesGroupees[] => {
  const parMesure = Map.groupBy(activites, (activite) =>
    activite.categorie === 'mesures' ? activite.idMesure : activite
  );
  return [...parMesure.values()];
};

export const regroupeParMois = (activites: Activite[]): EvenementsDuMois[] => {
  const parMois = Map.groupBy(activites, ({ date }) => moisDe(date));
  return [...parMois].map(([mois, activitesDuMois]) => ({
    mois,
    evenements: regroupeParMesure(activitesDuMois),
  }));
};
