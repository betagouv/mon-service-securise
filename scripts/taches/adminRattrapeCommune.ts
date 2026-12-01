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
import Service from '../../src/modeles/service.js';

/* eslint-disable no-restricted-syntax, no-await-in-loop */

type Comparaison = {
  idService: string;
  nomService: string;
  avant: Partial<DonneesEntite>;
  apres: Partial<DonneesEntite>;
};

const affiche = (message: string) => process.stdout.write(`${message}\n`);

program
  .name('admin:rattrape-communes')
  .description(
    "Rattrape le nom des communes enregistré avec l'enseigne « MAIRIE » au lieu du nom complet"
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
  echecs: { idService: string; message: string }[];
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
  sansSiret: number,
  persistance: Persistance | null
) => {
  const identiques = comparaisons.filter(sontIdentiques);
  const nomsDifferents = comparaisons.filter(nomEstDifferent);
  const autresDifferences = comparaisons.filter(
    (c) => !sontIdentiques(c) && !nomEstDifferent(c)
  );

  affiche('\n#### 🗒️ Rapport du rattrapage des communes\n---');
  affiche(`🗂️ Services analysés : ${comparaisons.length + sansSiret}`);
  affiche(`⏭️ Sans SIRET (ignorés) : ${sansSiret}`);
  affiche(`🟰 Entité identique : ${identiques.length}`);
  affiche(`✏️ Nom différent : ${nomsDifferents.length}`);
  affiche(
    `🔀 Autre différence (SIRET ou département seulement) : ${autresDifferences.length}`
  );

  if (nomsDifferents.length > 0) {
    affiche('\n#### ✏️ Avant / après pour les noms différents\n---');
    nomsDifferents.forEach(({ idService, nomService, avant, apres }) => {
      affiche(`- Service ${idService} « ${nomService} »`);
      affiche(`  avant : ${decris(avant)}`);
      affiche(`  après : ${decris(apres)}`);
    });
  }

  if (persistance) {
    affiche('\n#### 💾 Persistance\n---');
    affiche(`✅ Services persistés : ${persistance.persistes.length}`);
    affiche(`💥 Services en échec : ${persistance.echecs.length}`);
    persistance.echecs.forEach(({ idService, message }) =>
      affiche(`- Service ${idService} : ${message}`)
    );
  }
};

const rattrapeCommunes = async ({ dryRun }: { dryRun: boolean }) => {
  const depotDonnees = creeDepotDonnees();
  const completeEntite = entiteCompleteeEnCache();

  const services = await depotDonnees.tousLesServices();
  affiche(`🔎 ${services.length} service(s) à analyser…`);

  const organisationResponsable = (service: Service): DonneesEntite =>
    service.descriptionService.organisationResponsable.toJSON();
  const avecSiret = services.filter(
    (s: Service) => organisationResponsable(s).siret
  );

  const persiste = async (service: Service, apres: Partial<DonneesEntite>) => {
    const descriptionModifiable = service.descriptionService as {
      organisationResponsable: Entite;
    };
    descriptionModifiable.organisationResponsable = new Entite(apres);
    await depotDonnees.metsAJourService(service);
  };

  const persistance: Persistance = { persistes: [], echecs: [] };
  const persisteSiNecessaire = async (
    service: Service,
    comparaison: Comparaison
  ) => {
    if (dryRun || !nomEstDifferent(comparaison)) return '';
    try {
      await persiste(service, comparaison.apres);
      persistance.persistes.push(service.id);
      return ' → 💾 persisté';
    } catch (e) {
      const { message } = e as Error;
      persistance.echecs.push({ idService: service.id, message });
      return ` → 💥 échec : ${message}`;
    }
  };

  const comparaisons: Comparaison[] = [];
  for (const [index, service] of avecSiret.entries()) {
    const avant = organisationResponsable(service);
    const comparaison = {
      idService: service.id,
      nomService: service.nomService(),
      avant,
      apres: await completeEntite(avant),
    };
    comparaisons.push(comparaison);
    const resultatPersistance = await persisteSiNecessaire(
      service,
      comparaison
    );
    afficheProgression(
      index + 1,
      avecSiret.length,
      comparaison,
      resultatPersistance
    );
  }

  afficheRapport(
    comparaisons,
    services.length - avecSiret.length,
    dryRun ? null : persistance
  );
};

affiche(
  modeDryRun
    ? '🧪 Mode dry-run : aucune donnée ne sera modifiée'
    : '✍️ Mode réel : les services dont le nom diffère seront mis à jour'
);

await rattrapeCommunes({ dryRun: modeDryRun });

process.exit(0);
