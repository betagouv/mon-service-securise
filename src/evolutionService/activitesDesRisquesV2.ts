import { EvenementJournal } from '../adaptateurs/adaptateurJournalMSS.interface.js';
import { Gravite } from '../moteurRisques/v2/graviteObjectifsVises.js';
import { Vraisemblance } from '../moteurRisques/v2/vraisemblance/vraisemblance.types.js';
import { auteurDe } from './auteurDuJournal.js';
import {
  ActiviteDeRisque,
  ChangementDeRisque,
} from './serviceFilActivite.types.js';

type RisqueGeneral = {
  id: string;
  desactive: boolean;
  valeurGraviteCalculee: Gravite;
  valeurGraviteSurchargee: Gravite | null;
};

type RisqueSpecifique = {
  id: string;
  valeurGravite: Gravite;
  valeurVraisemblance: Vraisemblance;
};

type DonneesDesRisques = {
  risquesGeneraux: RisqueGeneral[];
  risquesSpecifiques: RisqueSpecifique[];
};

type ChangementIdentifie = ChangementDeRisque & { idRisque: string };

const AUCUN_RISQUE: DonneesDesRisques = {
  risquesGeneraux: [],
  risquesSpecifiques: [],
};

const changementsDuRisqueGeneral = (
  apres: RisqueGeneral,
  avant?: RisqueGeneral
): ChangementDeRisque[] => {
  const changements: ChangementDeRisque[] = [];

  const etaitDesactive = avant?.desactive ?? false;
  if (etaitDesactive !== apres.desactive)
    changements.push({
      changement: apres.desactive ? 'desactivation' : 'reactivation',
    });

  const surchargeAvant = avant?.valeurGraviteSurchargee ?? null;
  if (surchargeAvant !== apres.valeurGraviteSurchargee)
    changements.push({
      changement: 'gravite',
      avant: surchargeAvant ?? apres.valeurGraviteCalculee,
      apres: apres.valeurGraviteSurchargee ?? apres.valeurGraviteCalculee,
    });

  return changements;
};

const changementsDuRisqueSpecifique = (
  avant?: RisqueSpecifique,
  apres?: RisqueSpecifique
): ChangementDeRisque[] => {
  if (!avant) return [{ changement: 'ajout' }];
  if (!apres) return [{ changement: 'suppression' }];

  const changements: ChangementDeRisque[] = [];

  if (avant.valeurGravite !== apres.valeurGravite)
    changements.push({
      changement: 'gravite',
      avant: avant.valeurGravite,
      apres: apres.valeurGravite,
    });

  if (avant.valeurVraisemblance !== apres.valeurVraisemblance)
    changements.push({
      changement: 'vraisemblance',
      avant: avant.valeurVraisemblance,
      apres: apres.valeurVraisemblance,
    });

  return changements;
};

const changementsEntre = (
  avant: DonneesDesRisques,
  apres: DonneesDesRisques
): ChangementIdentifie[] => {
  const generauxAvant = new Map(avant.risquesGeneraux.map((r) => [r.id, r]));
  const specifiquesAvant = new Map(
    avant.risquesSpecifiques.map((r) => [r.id, r])
  );
  const specifiquesApres = new Map(
    apres.risquesSpecifiques.map((r) => [r.id, r])
  );
  const idsSpecifiques = new Set([
    ...specifiquesAvant.keys(),
    ...specifiquesApres.keys(),
  ]);

  return [
    ...apres.risquesGeneraux.flatMap((risque) =>
      changementsDuRisqueGeneral(risque, generauxAvant.get(risque.id)).map(
        (changement) => ({ idRisque: risque.id, ...changement })
      )
    ),
    ...[...idsSpecifiques].flatMap((idRisque) =>
      changementsDuRisqueSpecifique(
        specifiquesAvant.get(idRisque),
        specifiquesApres.get(idRisque)
      ).map((changement) => ({ idRisque, ...changement }))
    ),
  ];
};

const concerneUnSeulRisque = (changements: ChangementIdentifie[]) =>
  new Set(changements.map(({ idRisque }) => idRisque)).size === 1;

export const activitesDesRisquesV2 = (
  evenements: EvenementJournal[],
  nomsParIdHache: Map<string, string>,
  intitulesParId: Map<string, string>
): ActiviteDeRisque[] => {
  const chronologiques = evenements.toSorted((a, b) => +a.date - +b.date);
  const etats = chronologiques.map(
    ({ donnees }) => donnees as DonneesDesRisques
  );

  return chronologiques.flatMap((evenement, index) => {
    const estPremierEtat = index === 0;
    const changements = changementsEntre(
      estPremierEtat ? AUCUN_RISQUE : etats[index - 1],
      etats[index]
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
