import type { Situation, Tendance } from './evolution.types';
import {
  arrondis,
  formateEcart as formateEcartIndice,
  formateIndice,
  LIBELLE_INDICE_ANSSI,
  LIBELLE_INDICE_PERSONNALISE,
} from './presentationIndiceCyber';
import { nombreDeMesures } from './presentationStatuts';
import { sensDe } from './tendance';

export type ChiffreCle = {
  libelle: string;
  valeur: string;
  precision: string;
  sens: Tendance['sens'];
};

const formateEcartEntier = Intl.NumberFormat('fr-FR', {
  signDisplay: 'exceptZero',
}).format;

export const presenteChiffresCles = (
  debut: Situation,
  actuelle: Situation
): ChiffreCle[] => {
  const debuteAujourdhui = debut.date === actuelle.date;

  const compare = (
    libelle: string,
    avant: number,
    apres: number,
    formate: (valeur: number) => string,
    formateEcart: (ecart: number) => string,
    complement?: string
  ): ChiffreCle => {
    const ecart = apres - avant;
    const valeurs = debuteAujourdhui ? [apres] : [avant, apres];
    const precisions = [
      debuteAujourdhui ? undefined : formateEcart(ecart),
      complement,
    ];
    return {
      libelle,
      valeur: valeurs.map(formate).join(' → '),
      precision: precisions.filter(Boolean).join(' · '),
      sens: debuteAujourdhui ? 'stable' : sensDe(ecart),
    };
  };

  const compareIndices = (libelle: string, avant: number, apres: number) =>
    compare(libelle, arrondis(avant), arrondis(apres), formateIndice, (ecart) =>
      formateEcartIndice(arrondis(ecart))
    );

  const nombreMesures = nombreDeMesures(actuelle.statuts);

  return [
    compareIndices(
      LIBELLE_INDICE_PERSONNALISE,
      debut.indiceCyberPersonnalise,
      actuelle.indiceCyberPersonnalise
    ),
    compareIndices(
      LIBELLE_INDICE_ANSSI,
      debut.indiceCyber,
      actuelle.indiceCyber
    ),
    compare(
      'Mesures faites',
      debut.statuts.fait,
      actuelle.statuts.fait,
      String,
      formateEcartEntier,
      `sur ${nombreMesures} ${nombreMesures > 1 ? 'mesures' : 'mesure'}`
    ),
  ];
};
