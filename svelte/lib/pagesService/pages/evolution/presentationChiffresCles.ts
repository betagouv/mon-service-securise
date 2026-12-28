import { formateDateCourte } from '../../../ui/formatDate';
import type { Situation } from './evolution.types';
import {
  arrondis,
  formateEcart as formateEcartIndice,
  formateIndice,
  LIBELLE_INDICE_ANSSI,
  LIBELLE_INDICE_PERSONNALISE,
} from './presentationIndiceCyber';
import { nombreDeMesures } from './presentationStatuts';

type Appreciation = 'favorable' | 'defavorable' | 'neutre';

export type ChiffreCle = {
  libelle: string;
  valeur: string;
  precision: string;
  appreciation: Appreciation;
  lien?: string;
};

type Comparaison = {
  libelle: string;
  mesure: (situation: Situation) => number;
  precise?: (ecart: string) => string;
  sansEvolution?: string;
  baisseFavorable?: boolean;
  lien?: string;
};

const formateEcartEntier = Intl.NumberFormat('fr-FR', {
  signDisplay: 'exceptZero',
}).format;

const appreciationDe = (
  ecart: number,
  baisseFavorable: boolean
): Appreciation => {
  if (ecart === 0) return 'neutre';
  return ecart < 0 === baisseFavorable ? 'favorable' : 'defavorable';
};

const compare = (
  debut: Situation,
  actuelle: Situation,
  formate: (valeur: number) => string,
  formateEcart: (ecart: number) => string,
  {
    libelle,
    mesure,
    precise = (ecart) => ecart,
    sansEvolution = '',
    baisseFavorable = false,
    lien,
  }: Comparaison
): ChiffreCle => {
  const apres = mesure(actuelle);
  if (debut.date === actuelle.date)
    return {
      libelle,
      valeur: formate(apres),
      precision: sansEvolution,
      appreciation: 'neutre',
      lien,
    };

  const avant = mesure(debut);
  const ecart = arrondis(apres - avant);
  return {
    libelle,
    valeur: `${formate(avant)} → ${formate(apres)}`,
    precision: precise(formateEcart(ecart)),
    appreciation: appreciationDe(ecart, baisseFavorable),
    lien,
  };
};

export const presenteChiffresCles = (
  debut: Situation,
  actuelle: Situation,
  idService: string
): ChiffreCle[] => {
  const compareIndice = (comparaison: Comparaison) =>
    compare(debut, actuelle, formateIndice, formateEcartIndice, comparaison);
  const compareNombre = (comparaison: Comparaison) =>
    compare(debut, actuelle, String, formateEcartEntier, comparaison);

  const nombreMesures = nombreDeMesures(actuelle.statuts);
  const surLeTotal = `sur ${nombreMesures} ${nombreMesures > 1 ? 'mesures' : 'mesure'}`;
  const depuisLeDebut = (ecart: string) =>
    `${ecart} depuis le ${formateDateCourte(debut.date)}`;

  return [
    compareIndice({
      libelle: LIBELLE_INDICE_PERSONNALISE,
      mesure: (situation) => arrondis(situation.indiceCyberPersonnalise),
    }),
    compareIndice({
      libelle: LIBELLE_INDICE_ANSSI,
      mesure: (situation) => arrondis(situation.indiceCyber),
    }),
    compareNombre({
      libelle: 'Mesures faites',
      mesure: (situation) => situation.statuts.fait,
      precise: (ecart) => `${ecart} · ${surLeTotal}`,
      sansEvolution: surLeTotal,
    }),
    compareNombre({
      libelle: 'Mesures P1 non faites',
      mesure: (situation) => situation.mesuresP1NonFaites,
      precise: depuisLeDebut,
      baisseFavorable: true,
    }),
    compareNombre({
      libelle: "Mesures dont l'échéance est dépassée",
      mesure: (situation) => situation.mesuresEcheanceDepassee,
      precise: depuisLeDebut,
      baisseFavorable: true,
      ...(actuelle.mesuresEcheanceDepassee > 0 && {
        lien: `/service/${idService}/mesures?echeance=depassee`,
      }),
    }),
  ];
};
