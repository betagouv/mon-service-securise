import Dossier from '../dossier.js';
import Dossiers from '../dossiers.js';
import { DonneesAvis } from '../avis.js';
import { DonneesEtapeAvis } from '../etapes/etapeAvis.js';
import { TousReferentiels } from '../../referentiel.interface.js';

export type HomologationPrecedente = {
  decision: 'Homologuée' | 'Refusée';
  date: string;
  validite?: string;
  autorite: { nom: string; fonction: string };
  indiceCyber: string;
  avis: string[];
  reserves: string;
};

const NON_RENSEIGNE = '—';
const LONGUEUR_MAX_DES_RESERVES = 200;

const enJourMoisAnnee = new Intl.DateTimeFormat('fr', {
  timeZone: 'Europe/Paris',
}).format;

const auDixieme = new Intl.NumberFormat('fr', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
}).format;

const validiteDe = (dossier: Dossier, maintenant: Date) => {
  if (dossier.estRefuse()) return undefined;
  const echeance = dossier.dateProchaineHomologation();
  const libelleEcheance = maintenant > echeance ? 'échue le' : "jusqu'au";
  return `pour ${dossier.descriptionDureeValidite()}, ${libelleEcheance} ${enJourMoisAnnee(echeance)}`;
};

const indiceCyberDe = (
  { indiceCyber }: Dossier,
  referentiel: TousReferentiels
) =>
  indiceCyber === undefined || indiceCyber === null
    ? NON_RENSEIGNE
    : `${auDixieme(indiceCyber)} / ${referentiel.indiceCyberNoteMax()}`;

const avisSaisis = (dossier: Dossier) =>
  (dossier.avis.toJSON() as DonneesEtapeAvis).avis ?? [];

const libelleDuStatut = (
  { statut }: Partial<DonneesAvis>,
  referentiel: TousReferentiels
) =>
  (statut &&
    referentiel.statutsAvisDossierHomologation()[statut]?.description) ??
  '';

const avisEmis = (dossier: Dossier, referentiel: TousReferentiels) => {
  if (dossier.importe)
    return ['Importée, avis non saisis dans MonServiceSécurisé'];
  const libelles = avisSaisis(dossier).map((avis) =>
    libelleDuStatut(avis, referentiel)
  );
  if (libelles.length === 0) return ['Aucun avis saisi'];
  return [...new Set(libelles)].map((libelle) => {
    const nombre = libelles.filter((autre) => autre === libelle).length;
    return nombre > 1 ? `${libelle} (${nombre})` : libelle;
  });
};

const coupeALaFinDUnMot = (texte: string, longueurMax: number) => {
  if (texte.length <= longueurMax) return texte;
  const debut = texte.slice(0, longueurMax - 1);
  return `${debut.replace(/\s+\S*$/, '')}…`;
};

const surUneSeuleLigne = (texte: string) => texte.replace(/\s+/g, ' ').trim();

const reservesDe = (dossier: Dossier, referentiel: TousReferentiels) => {
  const commentaires = avisSaisis(dossier).flatMap((avis) => {
    const commentaire = surUneSeuleLigne(avis.commentaires ?? '');
    return commentaire
      ? [`${libelleDuStatut(avis, referentiel)} : ${commentaire}`]
      : [];
  });
  return commentaires.length === 0
    ? NON_RENSEIGNE
    : coupeALaFinDUnMot(commentaires.join('\n'), LONGUEUR_MAX_DES_RESERVES);
};

const parDateDecroissante = (a: Dossier, b: Dossier) =>
  new Date(b.decision.dateHomologation).getTime() -
  new Date(a.decision.dateHomologation).getTime();

export const homologationsPrecedentes = (
  dossiers: Dossiers,
  referentiel: TousReferentiels,
  maintenant: Date
): HomologationPrecedente[] =>
  dossiers
    .finalises()
    .sort(parDateDecroissante)
    .map((dossier) => ({
      decision: dossier.estRefuse() ? 'Refusée' : 'Homologuée',
      date: `le ${enJourMoisAnnee(new Date(dossier.decision.dateHomologation))}`,
      validite: validiteDe(dossier, maintenant),
      autorite: {
        nom: dossier.autorite.nom ?? '',
        fonction: dossier.autorite.fonction ?? '',
      },
      indiceCyber: indiceCyberDe(dossier, referentiel),
      avis: avisEmis(dossier, referentiel),
      reserves: reservesDe(dossier, referentiel),
    }));
