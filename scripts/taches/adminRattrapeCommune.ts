import { program } from 'commander';
import * as DepotDonnees from '../../src/depotDonnees.js';
import * as adaptateurEnvironnement from '../../src/adaptateurs/adaptateurEnvironnement.js';
import * as adaptateurRechercheEntrepriseAPI from '../../src/adaptateurs/adaptateurRechercheEntrepriseAPI.js';
import { fabriqueAdaptateurGestionErreur } from '../../src/adaptateurs/fabriqueAdaptateurGestionErreur.js';
import { fabriqueAdaptateurJWT } from '../../src/adaptateurs/adaptateurJWT.js';
import { fabriqueAdaptateurChiffrement } from '../../src/adaptateurs/fabriqueAdaptateurChiffrement.js';
import BusEvenements from '../../src/bus/busEvenements.js';
import { fabriqueReferentiel } from '../../src/fabriqueReferentiel.js';
import { fabriqueServiceCgu } from '../../src/serviceCgu.js';
import Entite, { DonneesEntite } from '../../src/modeles/entite.js';
import Utilisateur from '../../src/modeles/utilisateur.js';

/* eslint-disable no-restricted-syntax, no-await-in-loop */

type Comparaison = {
  idUtilisateur: string;
  avant: Partial<DonneesEntite>;
  apres: Partial<DonneesEntite>;
};

const NOM_ENTITE_MAIRIE = 'MAIRIE';
const normalise = (nom?: string) => nom?.trim().toLowerCase();
const sAppelleMairie = (nom?: string) =>
  normalise(nom) === normalise(NOM_ENTITE_MAIRIE);

const affiche = (message: string) => process.stdout.write(`${message}\n`);

program
  .name('admin:rattrape-communes')
  .description(
    "Rattrape le nom de l'entité des utilisateurs de communes, enregistré avec l'enseigne « MAIRIE » au lieu du nom complet"
  )
  .option(
    '--no-dry-run',
    'Désactive le dry-run (actif par défaut) : modifie réellement les données'
  )
  .parse();

const { dryRun: modeDryRun } = program.opts<{ dryRun: boolean }>();

const creeDepotDonnees = () => {
  const adaptateurGestionErreur = fabriqueAdaptateurGestionErreur();
  const referentiel = fabriqueReferentiel().v1();
  return DepotDonnees.creeDepot({
    adaptateurChiffrement: fabriqueAdaptateurChiffrement(),
    adaptateurEnvironnement,
    adaptateurRechercheEntite: adaptateurRechercheEntrepriseAPI,
    adaptateurJWT: fabriqueAdaptateurJWT(),
    serviceCgu: fabriqueServiceCgu({ referentiel }),
    busEvenements: new BusEvenements({ adaptateurGestionErreur }),
    referentiel,
    referentielV2: fabriqueReferentiel().v2(),
  });
};

const entiteCompleteeEnCache = () => {
  const cache = new Map<string, Promise<Partial<DonneesEntite>>>();
  return (donnees: DonneesEntite) => {
    if (!cache.has(donnees.siret))
      cache.set(
        donnees.siret,
        Entite.completeDonnees(donnees, adaptateurRechercheEntrepriseAPI)
      );
    return cache.get(donnees.siret)!;
  };
};

const sontIdentiques = ({ avant, apres }: Comparaison) =>
  avant.nom === apres.nom &&
  avant.siret === apres.siret &&
  avant.departement === apres.departement;

const nomEstDifferent = ({ avant, apres }: Comparaison) =>
  avant.nom !== apres.nom;

const decris = (entite: Partial<DonneesEntite>) =>
  `« ${entite.nom} » (SIRET ${entite.siret}, dép. ${entite.departement})`;

const statut = (comparaison: Comparaison) => {
  if (sontIdentiques(comparaison)) return '🟰 identique';
  if (nomEstDifferent(comparaison))
    return `✏️ « ${comparaison.avant.nom} » → « ${comparaison.apres.nom} »`;
  return '🔀 autre différence';
};

type Persistance = {
  persistes: string[];
  echecs: { idUtilisateur: string; message: string }[];
};

const afficheProgression = (
  position: number,
  total: number,
  comparaison: Comparaison,
  suffixe = ''
) =>
  affiche(
    `[${position}/${total}] SIRET ${comparaison.avant.siret} : ${statut(comparaison)}${suffixe}`
  );

const afficheRapport = (
  comparaisons: Comparaison[],
  ignores: number,
  persistance: Persistance | null
) => {
  const identiques = comparaisons.filter(sontIdentiques);
  const nomsDifferents = comparaisons.filter(nomEstDifferent);
  const autresDifferences = comparaisons.filter(
    (c) => !sontIdentiques(c) && !nomEstDifferent(c)
  );

  affiche('\n#### 🗒️ Rapport du rattrapage des communes des utilisateurs\n---');
  affiche(`🗂️ Utilisateurs analysés : ${comparaisons.length + ignores}`);
  affiche(
    `⏭️ Ignorés (sans SIRET ou entité ne s'appelant pas « ${NOM_ENTITE_MAIRIE} ») : ${ignores}`
  );
  affiche(`🟰 Entité identique : ${identiques.length}`);
  affiche(`✏️ Nom différent : ${nomsDifferents.length}`);
  affiche(
    `🔀 Autre différence (SIRET ou département seulement) : ${autresDifferences.length}`
  );

  if (nomsDifferents.length > 0) {
    affiche('\n#### ✏️ Avant / après pour les noms différents\n---');
    nomsDifferents.forEach(({ idUtilisateur, avant, apres }) => {
      affiche(`- Utilisateur ${idUtilisateur}`);
      affiche(`  avant : ${decris(avant)}`);
      affiche(`  après : ${decris(apres)}`);
    });
  }

  if (persistance) {
    affiche('\n#### 💾 Persistance\n---');
    affiche(`✅ Utilisateurs persistés : ${persistance.persistes.length}`);
    affiche(`💥 Utilisateurs en échec : ${persistance.echecs.length}`);
    persistance.echecs.forEach(({ idUtilisateur, message }) =>
      affiche(`- Utilisateur ${idUtilisateur} : ${message}`)
    );
  }
};

const rattrapeCommunes = async ({ dryRun }: { dryRun: boolean }) => {
  const depotDonnees = creeDepotDonnees();
  const completeEntite = entiteCompleteeEnCache();

  const utilisateurs: Utilisateur[] = await depotDonnees.tousUtilisateurs();
  affiche(`🔎 ${utilisateurs.length} utilisateur(s) à analyser…`);

  const entite = (utilisateur: Utilisateur): DonneesEntite =>
    utilisateur.entite.toJSON();
  const estUneMairieARattraper = (utilisateur: Utilisateur) => {
    const { siret, nom } = entite(utilisateur);
    return !!siret && sAppelleMairie(nom);
  };
  const aRattraper = utilisateurs.filter(estUneMairieARattraper);
  affiche(
    `🏛️ ${aRattraper.length} utilisateur(s) rattaché(s) à « ${NOM_ENTITE_MAIRIE} »`
  );

  const persiste = async (
    utilisateur: Utilisateur,
    apres: Partial<DonneesEntite>
  ) => {
    await depotDonnees.metsAJourUtilisateur(utilisateur.id, { entite: apres });
  };

  const persistance: Persistance = { persistes: [], echecs: [] };
  const persisteSiNecessaire = async (
    utilisateur: Utilisateur,
    comparaison: Comparaison
  ) => {
    if (dryRun || !nomEstDifferent(comparaison)) return '';
    try {
      await persiste(utilisateur, comparaison.apres);
      persistance.persistes.push(utilisateur.id);
      return ' → 💾 persisté';
    } catch (e) {
      const { message } = e as Error;
      persistance.echecs.push({ idUtilisateur: utilisateur.id, message });
      return ` → 💥 échec : ${message}`;
    }
  };

  const comparaisons: Comparaison[] = [];
  for (const [index, utilisateur] of aRattraper.entries()) {
    const avant = entite(utilisateur);
    const comparaison = {
      idUtilisateur: utilisateur.id,
      avant,
      apres: await completeEntite(avant),
    };
    comparaisons.push(comparaison);
    const resultatPersistance = await persisteSiNecessaire(
      utilisateur,
      comparaison
    );
    afficheProgression(
      index + 1,
      aRattraper.length,
      comparaison,
      resultatPersistance
    );
  }

  afficheRapport(
    comparaisons,
    utilisateurs.length - aRattraper.length,
    dryRun ? null : persistance
  );
};

affiche(
  modeDryRun
    ? '🧪 Mode dry-run : aucune donnée ne sera modifiée'
    : "✍️ Mode réel : les utilisateurs dont le nom de l'entité diffère seront mis à jour"
);

await rattrapeCommunes({ dryRun: modeDryRun });

process.exit(0);
