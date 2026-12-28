import { IdMesureV1 } from '../../donneesConversionReferentielMesures.js';
import { IdMesureV2 } from '../../donneesReferentielMesuresV2.js';
import ActiviteMesure, { IdMesure } from '../modeles/activiteMesure.js';
import Service from '../modeles/service.js';
import { UUID } from '../typesBasiques.js';
import {
  ActiviteDeMesure,
  ChangementDeMesure,
  ProprieteMesureSuivie,
} from './serviceFilActivite.types.js';

const nomDuContributeur = (service: Service, idUtilisateur: UUID) =>
  service.contributeurs
    .find((contributeur) => contributeur.idUtilisateur === idUtilisateur)
    ?.prenomNom();

const intituleDeMesure = (service: Service, idMesure: IdMesure) => {
  const { referentiel } = service;
  const id = idMesure as IdMesureV1 & IdMesureV2;
  return referentiel.estIdentifiantMesureConnu(id)
    ? referentiel.mesure(id).description
    : service.mesuresSpecifiques().avecId(idMesure as UUID)?.description;
};

const changementDe = (
  service: Service,
  { type, details }: ActiviteMesure
): ChangementDeMesure | undefined => {
  const valeurs = (propriete: ProprieteMesureSuivie): ChangementDeMesure => ({
    propriete,
    avant: details.ancienneValeur as string | undefined,
    apres: details.nouvelleValeur as string | undefined,
  });
  const responsable = () => nomDuContributeur(service, details.valeur as UUID);

  switch (type) {
    case 'ajoutStatut':
    case 'miseAJourStatut':
      return valeurs('statut');
    case 'ajoutPriorite':
    case 'miseAJourPriorite':
      return valeurs('priorite');
    case 'ajoutEcheance':
    case 'miseAJourEcheance':
    case 'suppressionEcheance':
      return valeurs('echeance');
    case 'ajoutResponsable':
      return { propriete: 'responsable', apres: responsable() };
    case 'suppressionResponsable':
      return { propriete: 'responsable', avant: responsable() };
    case 'ajoutCommentaire':
      return { propriete: 'commentaire' };
    default:
      return undefined;
  }
};

export const activitesDesMesures = (
  service: Service,
  activites: ActiviteMesure[]
): ActiviteDeMesure[] =>
  activites.flatMap((activite) => {
    const changement = changementDe(service, activite);
    if (!changement) return [];

    return {
      categorie: 'mesures',
      date: activite.date.toISOString(),
      idMesure: activite.idMesure,
      intitule: intituleDeMesure(service, activite.idMesure),
      auteur: nomDuContributeur(service, activite.idActeur),
      ...changement,
    };
  });
