import { EvenementJournal } from '../adaptateurs/adaptateurJournalMSS.interface.js';

export const auteurDe = (
  { donnees }: EvenementJournal,
  nomsParIdHache: Map<string, string>
) => {
  const { idUtilisateur } = donnees as { idUtilisateur?: string };
  return idUtilisateur && nomsParIdHache.get(idUtilisateur);
};
