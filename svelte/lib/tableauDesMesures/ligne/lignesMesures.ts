import { mesures } from '../stores/mesures.store';
import {
  type EcheanceMesure,
  type PrioriteMesure,
  Referentiel,
} from '../../ui/types.d';
import type { StatutMesure } from '../../modeles/modeleMesure';
import type { IdUtilisateur } from '../../mesure/mesure.d';
import type {
  IdMesureGenerale,
  MesureAEditer,
  MesureGenerale,
  MesureSpecifique,
} from '../tableauDesMesures.d';

export type LigneMesure = {
  cle: string;
  idMesure: string;
  mesure: MesureGenerale | MesureSpecifique;
  referentiel: Referentiel;
  indispensable: boolean;
  metadonnees: MesureAEditer['metadonnees'];
  modifieStatut: (statut: StatutMesure) => Promise<void>;
  modifiePriorite: (priorite: PrioriteMesure | undefined) => Promise<void>;
  modifieEcheance: (echeance: EcheanceMesure) => Promise<void>;
  modifieResponsables: (responsables: IdUtilisateur[]) => Promise<void>;
};

type Enregistre<Id> = (id: Id, avecToast?: boolean) => Promise<void>;

export const ligneMesureGenerale = (
  id: IdMesureGenerale,
  mesure: MesureGenerale,
  enregistre: Enregistre<IdMesureGenerale>
): LigneMesure => ({
  cle: id,
  idMesure: id,
  mesure,
  referentiel: mesure.referentiel,
  indispensable: mesure.indispensable,
  metadonnees: { typeMesure: 'GENERALE', idMesure: id },
  modifieStatut: async (statut) => {
    mesures.metAJourStatutMesureGenerale(id, statut);
    await enregistre(id, true);
  },
  modifiePriorite: async (priorite) => {
    mesures.metAJourPrioriteMesureGenerale(id, priorite);
    await enregistre(id);
  },
  modifieEcheance: async (echeance) => {
    mesures.metAJourEcheanceMesureGenerale(id, echeance);
    await enregistre(id);
  },
  modifieResponsables: async (responsables) => {
    mesures.metAJourResponsablesMesureGenerale(id, responsables);
    await enregistre(id);
  },
});

export const ligneMesureSpecifique = (
  mesure: MesureSpecifique,
  toutesLesMesuresSpecifiques: MesureSpecifique[],
  enregistre: Enregistre<number>
): LigneMesure => {
  const indexReel = toutesLesMesuresSpecifiques.indexOf(mesure);
  return {
    cle: `specifique-${indexReel}`,
    idMesure: mesure.id,
    mesure,
    referentiel: Referentiel.SPECIFIQUE,
    indispensable: false,
    metadonnees: { typeMesure: 'SPECIFIQUE', idMesure: indexReel },
    modifieStatut: async (statut) => {
      mesures.metAJourStatutMesureSpecifique(indexReel, statut);
      await enregistre(indexReel, true);
    },
    modifiePriorite: async (priorite) => {
      mesures.metAJourPrioriteMesureSpecifique(indexReel, priorite);
      await enregistre(indexReel);
    },
    modifieEcheance: async (echeance) => {
      mesures.metAJourEcheanceMesureSpecifique(indexReel, echeance);
      await enregistre(indexReel);
    },
    modifieResponsables: async (responsables) => {
      mesures.metAJourResponsablesMesureSpecifique(indexReel, responsables);
      await enregistre(indexReel);
    },
  };
};
