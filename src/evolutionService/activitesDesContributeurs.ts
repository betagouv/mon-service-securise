import { EvenementJournal } from '../adaptateurs/adaptateurJournalMSS.interface.js';
import { Role } from '../modeles/autorisations/autorisation.js';
import { ActiviteDeContributeur } from './serviceFilActivite.types.js';

type DonneesDesDroits = {
  autorisations: Array<{ idUtilisateur: string; droit: Role }>;
};

const droitsParContributeur = ({ donnees }: EvenementJournal) =>
  new Map(
    (donnees as DonneesDesDroits).autorisations.map(
      ({ idUtilisateur, droit }) => [idUtilisateur, droit]
    )
  );

export const activitesDesContributeurs = (
  evenements: EvenementJournal[],
  nomsParIdHache: Map<string, string>
): ActiviteDeContributeur[] => {
  const etats = evenements
    .toSorted((a, b) => +a.date - +b.date)
    .map((evenement) => ({
      date: evenement.date.toISOString(),
      droits: droitsParContributeur(evenement),
    }));

  return etats.slice(1).flatMap(({ date, droits }, index) => {
    const droitsPrecedents = etats[index].droits;
    const idsHaches = new Set([...droitsPrecedents.keys(), ...droits.keys()]);

    return [...idsHaches]
      .map((idHache) => ({
        categorie: 'contributeurs' as const,
        date,
        contributeur: nomsParIdHache.get(idHache),
        avant: droitsPrecedents.get(idHache),
        apres: droits.get(idHache),
      }))
      .filter(({ avant, apres }) => avant !== apres);
  });
};
