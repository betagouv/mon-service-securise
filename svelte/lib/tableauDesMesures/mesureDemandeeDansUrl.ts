import type { MesureAEditer, Mesures } from './tableauDesMesures.d';
import {
  type Avancement,
  avancementDeLaMesure,
} from './stores/rechercheParAvancement.store';

type MesureDemandee = {
  mesureAEditer: MesureAEditer;
  avancement: Avancement;
  onglet?: string;
  parametreAEnlever: 'idModele' | 'idMesure';
};

const mesureSpecifiqueDemandee = (
  idModele: string,
  mesures: Mesures
): MesureDemandee | undefined => {
  const index = mesures.mesuresSpecifiques.findIndex(
    (mesure) => mesure.idModele === idModele
  );
  if (index === -1) return undefined;

  const mesure = mesures.mesuresSpecifiques[index];
  return {
    mesureAEditer: {
      mesure: { ...mesure },
      metadonnees: { typeMesure: 'SPECIFIQUE', idMesure: index },
    },
    avancement: avancementDeLaMesure(mesure),
    parametreAEnlever: 'idModele',
  };
};

const mesureGeneraleDemandee = (
  idMesure: string,
  mesures: Mesures
): MesureDemandee | undefined => {
  const mesure = mesures.mesuresGenerales[idMesure];
  if (!mesure) return undefined;

  return {
    mesureAEditer: {
      mesure: { ...mesure },
      metadonnees: { typeMesure: 'GENERALE', idMesure },
    },
    avancement: avancementDeLaMesure(mesure),
    parametreAEnlever: 'idMesure',
  };
};

export const mesureDemandeeDansUrl = (
  parametres: URLSearchParams,
  mesures: Mesures
): MesureDemandee | undefined => {
  const idModele = parametres.get('idModele');
  const idMesure = parametres.get('idMesure');

  const demande =
    (idModele && mesureSpecifiqueDemandee(idModele, mesures)) ||
    (idMesure && mesureGeneraleDemandee(idMesure, mesures)) ||
    undefined;
  if (!demande) return undefined;

  return { ...demande, onglet: parametres.get('onglet') || undefined };
};
