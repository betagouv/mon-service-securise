import { EvenementJournal } from '../adaptateurs/adaptateurJournalMSS.interface.js';
import { auteurDe } from './auteurDuJournal.js';
import {
  ActiviteDeRisque,
  ChangementDeRisque,
} from './serviceFilActivite.types.js';
import { parDateAsc } from './triParDate.js';

type AvecId = { id: string };

type DonneesDesRisques<GENERAL, SPECIFIQUE> = {
  risquesGeneraux: GENERAL[];
  risquesSpecifiques: SPECIFIQUE[];
};

type Comparateurs<GENERAL, SPECIFIQUE> = {
  general: (apres: GENERAL, avant?: GENERAL) => ChangementDeRisque[];
  specifique: (apres: SPECIFIQUE, avant: SPECIFIQUE) => ChangementDeRisque[];
};

type ChangementIdentifie = ChangementDeRisque & { idRisque: string };

const parId = <T extends AvecId>(risques: T[]) =>
  new Map(risques.map((risque) => [risque.id, risque]));

const changementsEntre = <GENERAL extends AvecId, SPECIFIQUE extends AvecId>(
  avant: DonneesDesRisques<GENERAL, SPECIFIQUE>,
  apres: DonneesDesRisques<GENERAL, SPECIFIQUE>,
  comparateurs: Comparateurs<GENERAL, SPECIFIQUE>
): ChangementIdentifie[] => {
  const generauxAvant = parId(avant.risquesGeneraux);
  const specifiquesAvant = parId(avant.risquesSpecifiques);
  const specifiquesApres = parId(apres.risquesSpecifiques);
  const idsSpecifiques = new Set([
    ...specifiquesAvant.keys(),
    ...specifiquesApres.keys(),
  ]);

  const changementsDuSpecifique = (idRisque: string): ChangementDeRisque[] => {
    const risqueAvant = specifiquesAvant.get(idRisque);
    const risqueApres = specifiquesApres.get(idRisque);
    if (!risqueAvant) return [{ changement: 'ajout' }];
    if (!risqueApres) return [{ changement: 'suppression' }];
    return comparateurs.specifique(risqueApres, risqueAvant);
  };

  return [
    ...apres.risquesGeneraux.flatMap((risque) =>
      comparateurs
        .general(risque, generauxAvant.get(risque.id))
        .map((changement) => ({ idRisque: risque.id, ...changement }))
    ),
    ...[...idsSpecifiques].flatMap((idRisque) =>
      changementsDuSpecifique(idRisque).map((changement) => ({
        idRisque,
        ...changement,
      }))
    ),
  ];
};

const concerneUnSeulRisque = (changements: ChangementIdentifie[]) =>
  new Set(changements.map(({ idRisque }) => idRisque)).size === 1;

export const activitesDesRisques = <
  GENERAL extends AvecId,
  SPECIFIQUE extends AvecId,
>(
  evenements: EvenementJournal[],
  comparateurs: Comparateurs<GENERAL, SPECIFIQUE>,
  nomsParIdHache: Map<string, string>,
  intitulesParId: Map<string, string>
): ActiviteDeRisque[] => {
  const chronologiques = parDateAsc(evenements);
  const etats = chronologiques.map(
    ({ donnees }) => donnees as DonneesDesRisques<GENERAL, SPECIFIQUE>
  );

  return chronologiques.flatMap((evenement, index) => {
    const estPremierEtat = index === 0;
    const changements = changementsEntre(
      estPremierEtat
        ? { risquesGeneraux: [], risquesSpecifiques: [] }
        : etats[index - 1],
      etats[index],
      comparateurs
    );

    // Chaque évènement naît d'une action sur un seul risque : un premier état
    // qui en montre plusieurs contient des changements antérieurs au journal.
    if (estPremierEtat && !concerneUnSeulRisque(changements)) return [];

    return changements.map(({ idRisque, ...changement }) => ({
      categorie: 'risques',
      date: evenement.date.toISOString(),
      auteur: auteurDe(evenement, nomsParIdHache),
      intitule: intitulesParId.get(idRisque),
      ...changement,
    }));
  });
};
