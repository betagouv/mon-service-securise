import { EvenementJournal } from '../adaptateurs/adaptateurJournalMSS.interface.js';
import Service from '../modeles/service.js';
import { auteurDe } from './auteurDuJournal.js';
import { ActiviteHomologation } from './serviceFilActivite.types.js';

type DonneesHomologation = { dateHomologation: string; refusee?: boolean };

const auteurDeLHomologation = (
  { dateHomologation, refusee }: DonneesHomologation,
  evenements: EvenementJournal[],
  nomsParIdHache: Map<string, string>
) => {
  const correspondants = evenements.filter((evenement) => {
    const donnees = evenement.donnees as DonneesHomologation;
    return (
      donnees.dateHomologation === dateHomologation &&
      !!donnees.refusee === !!refusee
    );
  });
  const auteurs = new Set(
    correspondants.map((evenement) => auteurDe(evenement, nomsParIdHache))
  );

  // Le journal ne connaît pas l'identifiant du dossier : si plusieurs
  // personnes correspondent, on ne peut pas savoir laquelle est l'auteur.
  return auteurs.size === 1 ? [...auteurs][0] : undefined;
};

export const activitesDesHomologations = (
  service: Service,
  evenements: EvenementJournal[],
  nomsParIdHache: Map<string, string>,
  maintenant: Date
): ActiviteHomologation[] =>
  service.dossiers
    .finalises()
    .map(({ decision }) => ({
      categorie: 'homologation' as const,
      date: new Date(decision.dateHomologation).toISOString(),
      auteur: auteurDeLHomologation(decision, evenements, nomsParIdHache),
      refusee: !!decision.refusee,
    }))
    .filter(({ date }) => date <= maintenant.toISOString());
