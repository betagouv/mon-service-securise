import { formateDateCourte } from '../../../ui/formatDate';
import type { HomologationARenouveler } from './evolution.types';

const MS_PAR_JOUR = 24 * 60 * 60 * 1000;
const JOURS_PAR_MOIS = 365.25 / 12;

const joursAvant = (dateExpiration: string) => {
  const maintenant = new Date();
  const aujourdhui = Date.UTC(
    maintenant.getFullYear(),
    maintenant.getMonth(),
    maintenant.getDate()
  );
  return (new Date(dateExpiration).getTime() - aujourdhui) / MS_PAR_JOUR;
};

const delaiAvant = (dateExpiration: string) => {
  const jours = joursAvant(dateExpiration);
  if (jours >= 30) return `dans ${Math.round(jours / JOURS_PAR_MOIS)} mois`;

  return new Intl.RelativeTimeFormat('fr-FR', { numeric: 'auto' }).format(
    jours,
    'day'
  );
};

export const presenteHomologation = ({
  statut,
  dateHomologation,
  dateExpiration,
  dureeValidite,
  estUnRenouvellement,
}: HomologationARenouveler) => {
  const decision = estUnRenouvellement ? 'renouvelée' : 'prononcée';

  return {
    titre:
      statut === 'expiree'
        ? 'Homologation expirée'
        : `Homologation à renouveler : expire ${delaiAvant(dateExpiration)}`,
    validite: `Valable jusqu'au ${formateDateCourte(dateExpiration)}, ${decision} le ${formateDateCourte(dateHomologation)} pour ${dureeValidite}.`,
  };
};
