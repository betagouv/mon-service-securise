import { Automizer, ISlide, modify } from 'pptx-automizer';
import { MODELE, SLIDE_HOMOLOGATIONS_PRECEDENTES } from '../template.js';
import { ecrisNumeroDePage } from '../formes.js';
import { decoupeEnPagesALaHauteur } from '../pagination.js';
import {
  auPluriel,
  nombreDeLignesALaLargeurEnArial,
  unParagrapheParLigne,
} from '../texte.js';
import { HomologationPrecedente } from '../../../modeles/objetsPowerpoint/homologationsPrecedentes.js';

const NOMBRE_DE_LIGNES_DU_TABLEAU = 3;
const HAUT_DE_LA_PREMIERE_LIGNE = 3119296;
const BAS_DES_HOMOLOGATIONS = 9786938 - 114300;
const MARGE_VERTICALE_D_UNE_LIGNE = 190500;
const MARGES_INTERNES_D_UN_TEXTE = 2 * 25400;
const TAILLE_DU_TEXTE = 18;
const HAUTEUR_D_UNE_LIGNE_DE_TEXTE = 307594;

const LARGEURS_DES_CELLULES = {
  decision: 3200000,
  validite: 3200000,
  autorite: 2740000,
  'indice-cyber': 1500000,
  avis: 2850000,
  reserves: 5233200,
};

type Cellule = keyof typeof LARGEURS_DES_CELLULES;
type TextesDUneLigne = Record<Cellule, string>;
type DispositionDUneLigne = { y: number; hauteur: number };

const CELLULES_EN_GRAS: Cellule[] = ['decision', 'avis'];
const PART_DE_LARGEUR_UTILE_EN_GRAS = 0.92;

const CELLULES = Object.keys(LARGEURS_DES_CELLULES) as Cellule[];

const textesDeLaLigne = ({
  decision,
  date,
  validite,
  autorite,
  indiceCyber,
  avis,
  reserves,
}: HomologationPrecedente): TextesDUneLigne => ({
  decision,
  validite: validite ? `${date}\n${validite}` : date,
  autorite: `${autorite.nom}\n${autorite.fonction}`,
  'indice-cyber': indiceCyber,
  avis: avis.join('\n'),
  reserves,
});

const largeurUtile = (cellule: Cellule) => {
  const largeur = LARGEURS_DES_CELLULES[cellule] - MARGES_INTERNES_D_UN_TEXTE;
  return CELLULES_EN_GRAS.includes(cellule)
    ? largeur * PART_DE_LARGEUR_UTILE_EN_GRAS
    : largeur;
};

const hauteurDuTexte = (cellule: Cellule, texte: string) =>
  nombreDeLignesALaLargeurEnArial(
    texte,
    largeurUtile(cellule),
    TAILLE_DU_TEXTE
  ) * HAUTEUR_D_UNE_LIGNE_DE_TEXTE;

const decalageDansLaLigne = (cellule: Cellule) =>
  cellule === 'validite' ? HAUTEUR_D_UNE_LIGNE_DE_TEXTE : 0;

const hauteurDeLaLigne = (textes: TextesDUneLigne) =>
  Math.max(
    ...CELLULES.map(
      (cellule) =>
        decalageDansLaLigne(cellule) + hauteurDuTexte(cellule, textes[cellule])
    )
  ) +
  MARGES_INTERNES_D_UN_TEXTE +
  2 * MARGE_VERTICALE_D_UNE_LIGNE;

const disposeLesLignes = (homologations: HomologationPrecedente[]) =>
  homologations.reduce<DispositionDUneLigne[]>((lignes, homologation) => {
    const precedente = lignes[lignes.length - 1];
    return [
      ...lignes,
      {
        y: precedente
          ? precedente.y + precedente.hauteur
          : HAUT_DE_LA_PREMIERE_LIGNE,
        hauteur: hauteurDeLaLigne(textesDeLaLigne(homologation)),
      },
    ];
  }, []);

const tiennentSurLaPage = (homologations: HomologationPrecedente[]) => {
  const derniere = disposeLesLignes(homologations)[homologations.length - 1];
  return (
    homologations.length <= NOMBRE_DE_LIGNES_DU_TABLEAU &&
    derniere.y + derniere.hauteur <= BAS_DES_HOMOLOGATIONS
  );
};

const ecrisLaLigne = (
  slide: ISlide,
  forme: (partie: string) => string,
  textes: TextesDUneLigne,
  { y, hauteur }: DispositionDUneLigne
) => {
  slide.modifyElement(forme('fond'), modify.setPosition({ y, h: hauteur }));
  CELLULES.forEach((cellule) =>
    slide.modifyElement(forme(cellule), [
      modify.setPosition({
        y: y + MARGE_VERTICALE_D_UNE_LIGNE + decalageDansLaLigne(cellule),
        h:
          hauteurDuTexte(cellule, textes[cellule]) + MARGES_INTERNES_D_UN_TEXTE,
      }),
      modify.setText(textes[cellule]),
      unParagrapheParLigne,
    ])
  );
};

const ecrisLesLignes = (
  slide: ISlide,
  homologations: HomologationPrecedente[]
) => {
  const lignes = disposeLesLignes(homologations);
  Array.from(
    { length: NOMBRE_DE_LIGNES_DU_TABLEAU },
    (_, index) => index
  ).forEach((index) => {
    const homologation = homologations[index];
    const forme = (partie: string) => `homologation-${index + 1}-${partie}`;
    if (!homologation) {
      ['fond', ...CELLULES].forEach((partie) =>
        slide.removeElement(forme(partie))
      );
      return;
    }
    ecrisLaLigne(slide, forme, textesDeLaLigne(homologation), lignes[index]);
  });
};

const totalDesHomologations = (nombre: number) =>
  auPluriel(
    nombre,
    '1 homologation précédente pour ce service.',
    `${nombre} homologations précédentes pour ce service, de la plus récente à la plus ancienne.`
  );

export const ajouteLesHomologationsPrecedentes = (
  presentation: Automizer,
  homologations: HomologationPrecedente[]
) => {
  if (homologations.length === 0) return;

  const pages = decoupeEnPagesALaHauteur(homologations, tiennentSurLaPage);
  pages.forEach((homologationsDeLaPage, index) => {
    presentation.addSlide(MODELE, SLIDE_HOMOLOGATIONS_PRECEDENTES, (slide) => {
      ecrisNumeroDePage(
        slide,
        'homologations-precedentes-titre',
        index + 1,
        pages.length
      );
      slide.modifyElement(
        'homologations-precedentes-total',
        modify.setText(totalDesHomologations(homologations.length))
      );
      ecrisLesLignes(slide, homologationsDeLaPage);
    });
  });
};
