import axios from 'axios';
import axiosRetry from 'axios-retry';
import { fabriqueAdaptateurGestionErreur } from './fabriqueAdaptateurGestionErreur.js';
import { enCadence } from '../utilitaires/pThrottle.js';

const fabriqueAxiosAdaptateur = () => {
  const instance = axios.create();

  const septParSeconde = Math.ceil(1000 / 7);
  const laissePasserLaRequete = async (config) => config;
  instance.interceptors.request.use(
    enCadence(septParSeconde, laissePasserLaRequete)
  );

  axiosRetry(instance, {
    retries: 3,
    retryCondition: (e) => e.response?.status === 429,
    retryDelay: (retryCount, e) => {
      const retryAfter = e.response?.headers?.['retry-after'];
      return retryAfter
        ? Number(retryAfter) * 1000
        : axiosRetry.exponentialDelay(retryCount);
    },
  });

  return instance;
};

const axiosQuiRetry = fabriqueAxiosAdaptateur();

const extraisDepartement = (commune) => {
  if (!commune) {
    return null;
  }

  return commune.startsWith('97') || commune.startsWith('98')
    ? commune.slice(0, 3)
    : commune.slice(0, 2);
};

const estUnSiret = (terme) => terme.match('^[0-9 ]+$');
const estUnSiretComplet = (terme) => terme.match(/^\d{14}$/);

const NATURE_JURIDIQUE_COMMUNE = '7210';
const estUneCommune = (resultat) =>
  resultat.nature_juridique === NATURE_JURIDIQUE_COMMUNE;

const extraisInfosEtablissement = (terme, resultat) => {
  let nom = resultat.nom_complet;
  let { departement, siret } = resultat.siege;

  const aUnEtablissement =
    resultat.matching_etablissements &&
    resultat.matching_etablissements.length > 0;

  if (estUnSiret(terme) && aUnEtablissement) {
    const premierEtablissement = resultat.matching_etablissements[0];

    departement = extraisDepartement(premierEtablissement.commune);
    siret = premierEtablissement.siret;

    const aUneListeEnseigne =
      premierEtablissement.liste_enseignes &&
      premierEtablissement.liste_enseignes.length > 0;
    if (aUneListeEnseigne && !estUneCommune(resultat))
      // eslint-disable-next-line prefer-destructuring
      nom = premierEtablissement.liste_enseignes[0];
  }

  return { nom, departement, siret };
};

const rechercheOrganisations = async (
  terme,
  departement,
  instanceAxios = axiosQuiRetry
) => {
  try {
    const reponse = await instanceAxios.get(
      'https://recherche-entreprises.api.gouv.fr/search',
      {
        params: {
          q: terme,
          ...(departement && { departement }),
          per_page: 25,
          page: 1,
          limite_matching_etablissements: 1,
          est_entrepreneur_individuel: false,
          mtm_campaign: 'mon-service-securise',
        },
      }
    );

    return reponse.data.results
      .filter((r) => r.siege.departement !== null)
      .map((r) => extraisInfosEtablissement(terme, r));
  } catch (e) {
    fabriqueAdaptateurGestionErreur().logueErreur(e, {
      'Erreur renvoyée par API recherche-entreprise': e.response?.data,
      'Statut HTTP': e.response?.status,
    });

    return estUnSiretComplet(terme) ? [{ siret: terme }] : [];
  }
};

const recupereDetailsOrganisation = async (
  siret,
  instanceAxios = axiosQuiRetry
) => {
  try {
    const reponse = await instanceAxios.get(
      'https://recherche-entreprises.api.gouv.fr/search',
      {
        params: {
          q: siret,
          per_page: 1,
          page: 1,
          limite_matching_etablissements: 1,
          mtm_campaign: 'mon-service-securise',
        },
      }
    );

    if (reponse.data.results.length !== 1) {
      fabriqueAdaptateurGestionErreur().logueErreur(
        new Error(
          `Recherche entreprise: résultat inattendu pour le SIRET ${siret}`
        ),
        { "Reponse de l'API recherche-entreprises": reponse.data }
      );
      return undefined;
    }

    const [entiteApi] = reponse.data.results;
    const etablissement = entiteApi.matching_etablissements[0];

    return {
      natureJuridique: entiteApi.nature_juridique,
      categorieEntreprise: entiteApi.categorie_entreprise,
      trancheEffectifSalarie: etablissement.tranche_effectif_salarie,
      finances: entiteApi.finances
        ? Object.fromEntries(
            Object.entries(entiteApi.finances).map(
              ([cle, { ca, resultat_net: resultatNet }]) => [
                cle,
                { ca, resultatNet },
              ]
            )
          )
        : null,
      complements: {
        collectiviteTerritoriale:
          entiteApi.complements?.collectivite_territoriale,
        estAssociation: entiteApi.complements?.est_association,
        identifiantAssociation: entiteApi.complements?.identifiant_association,
        estAdministration: entiteApi.complements?.est_administration,
      },
      sectionActivitePrincipale: entiteApi.section_activite_principale,
      departement: extraisDepartement(etablissement.commune),
      region: etablissement.region,
    };
  } catch (e) {
    fabriqueAdaptateurGestionErreur().logueErreur(e, {
      'Erreur renvoyée par API recherche-entreprise': e.response?.data,
      'Statut HTTP': e.response?.status,
    });
    return undefined;
  }
};

export {
  fabriqueAxiosAdaptateur,
  rechercheOrganisations,
  recupereDetailsOrganisation,
};
