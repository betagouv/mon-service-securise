<script lang="ts">
  import {
    servicesAvecMesuresAssociees,
    servicesAvecMesuresAssocieesEnCoursDeChargement,
  } from './servicesAssocies/servicesAvecMesuresAssociees.store';
  import { onMount } from 'svelte';
  import ModaleDetailsMesure from './kit/ModaleDetailsMesure.svelte';
  import {
    Referentiel,
    type ReferentielStatut,
    type ReferentielTypesService,
  } from '../ui/types.d';
  import type { ConfigurationFiltrage } from '../ui/Tableau.svelte';
  import BarreDeRecherche from '../ui/BarreDeRecherche.svelte';
  import ListeDeroulanteRiche from '../ui/ListeDeroulanteRiche.svelte';
  import TableauVideAucunResultat from '../ui/TableauVideAucunResultat.svelte';
  import { filtreDonnees } from '../ui/filtrageDesDonnees';
  import { ciblage, cibleDeVisiteGuidee } from '../visiteGuideeSPA/ciblage';
  import CartoucheIdentifiantMesure from '../ui/CartoucheIdentifiantMesure.svelte';
  import CartoucheCategorieMesure from '../ui/CartoucheCategorieMesure.svelte';
  import CartoucheReferentiel from '../ui/CartoucheReferentiel.svelte';
  import { mesuresAvecServicesAssociesStore } from './servicesAssocies/mesuresAvecServicesAssocies.store';
  import Bouton from '../ui/Bouton.svelte';
  import { tiroirStore } from '../ui/stores/tiroir.store';
  import TiroirModificationMultipleMesuresGenerales from './mesureGenerale/modification/TiroirModificationMultipleMesuresGenerales.svelte';
  import {
    modelesMesureGenerale,
    seulementCellesDeLaVersion,
    storeVersionsDeService,
  } from './mesureGenerale/modelesMesureGenerale.store';
  import ModaleRapportModification from './modificationStatutPrecision/rapport/ModaleRapportModification.svelte';
  import Loader from '../ui/Loader.svelte';
  import Toaster from '../ui/Toaster.svelte';
  import { modelesMesureSpecifique } from '../ui/stores/modelesMesureSpecifique.store';
  import type {
    CapaciteAjoutDeMesure,
    ListeMesuresProps,
    ModeleDeMesure,
  } from './listeMesures.d';
  import TitreOngletDSFR from '../ui/TitreOngletDSFR.svelte';
  import { empecheLeDefilementDesOnglets } from '../ui/directives/empecheLeDefilementDesOnglets';
  import TiroirAjoutModeleMesureSpecifique from './mesureSpecifique/ajout/TiroirAjoutModeleMesureSpecifique.svelte';
  import TiroirConfigurationModeleMesureSpecifique from './mesureSpecifique/configuration/TiroirConfigurationModeleMesureSpecifique.svelte';
  import TiroirTeleversementModeleMesureSpecifique from './televersement/TiroirTeleversementModeleMesureSpecifique.svelte';
  import TableauVideMesuresSpecifiques from './mesureSpecifique/TableauVideMesuresSpecifiques.svelte';
  import FiltreSurV1V2 from './FiltreSurV1V2.svelte';
  import type { VersionService } from '../../../src/modeles/versionService';
  import CartoucheThematique from '../ui/CartoucheThematique.svelte';
  import { thematiques } from './thematiques';
  import { derived } from 'svelte/store';
  import { singulierPluriel } from '../outils/string';
  import ActionsComplementaires from './ActionsComplementaires.svelte';
  import EncartReferentielsExternes from '../referentielsExternesDeMesures/EncartReferentielsExternes.svelte';
  import {
    LIBELLES_REFERENTIELS_EXTERNES,
    type ReferentielExterne,
  } from '../referentielsExternesDeMesures/referentielsExternes';
  import EncartApplicationMesuresAServices from './applicationMesuresAServices/EncartApplicationMesuresAServices.svelte';
  import TagsDuModele from './tags/TagsDuModele.svelte';
  import OutilTaguerMesures from './tags/OutilTaguerMesures.svelte';
  import TiroirTagsModelesMesure from './tags/TiroirTagsModelesMesure.svelte';
  import { featureFlags } from '../ui/stores/featureFlags.store';
  import { idsModelesModifiables } from './tags/idsModelesModifiables';

  interface Props {
    statuts: ReferentielStatut;
    categories: ListeMesuresProps['categories'];
    typesService: ReferentielTypesService;
    capaciteAjoutDeMesure: CapaciteAjoutDeMesure;
    modeVisiteGuidee?: boolean;
    utilisateurEstAdmin?: boolean;
  }

  let {
    statuts,
    categories,
    typesService,
    capaciteAjoutDeMesure,
    modeVisiteGuidee = false,
    utilisateurEstAdmin = false,
  }: Props = $props();

  onMount(async () => {
    if (!modeVisiteGuidee) {
      await servicesAvecMesuresAssociees.rafraichis();
    } else {
      servicesAvecMesuresAssociees.set([]);
    }
  });

  const requete = new URLSearchParams(window.location.search);

  const valeursOnglets = ['toutes', 'generales', 'specifiques'];
  type OngletListeMesures = (typeof valeursOnglets)[number];

  let modaleDetailsMesure: ModaleDetailsMesure | undefined = $state();

  let ongletActif: OngletListeMesures = $state('toutes');

  $effect(() => {
    const ongletDemande = requete.get('ongletActif') as OngletListeMesures;
    ongletActif = valeursOnglets.includes(ongletDemande)
      ? ongletDemande
      : 'toutes';
  });

  const itemsFiltrageReferentiel = [
    { libelle: 'ANSSI', valeur: Referentiel.ANSSI, idCategorie: 'referentiel' },
    { libelle: 'CNIL', valeur: Referentiel.CNIL, idCategorie: 'referentiel' },
  ];

  let itemsFiltrageCategories = $derived(
    categories.map((c) => ({
      libelle: c.label,
      valeur: c.id,
      idCategorie: 'categorie',
    }))
  );

  const itemsFiltrageThematiques = thematiques.map((t) => ({
    libelle: t,
    valeur: t,
    idCategorie: 'thematique',
  }));

  const itemsFiltrageReferentielsExternes = Object.entries(
    LIBELLES_REFERENTIELS_EXTERNES
  ).map(([cle, valeur]) => ({
    libelle: valeur,
    valeur: cle,
    idCategorie: 'referentielsExternes',
  }));

  let afficherReferentielsExternes = $state(false);

  const groupeReferentiel = { id: 'referentiel', libelle: 'Référentiel' };
  const groupeCategorie = { id: 'categorie', libelle: 'Catégories' };
  const groupeThematique = { id: 'thematique', libelle: 'Thématiques' };
  const groupeReferentielsExternes = {
    id: 'referentielsExternes',
    libelle: "Référentiels d'exigences associés",
  };

  type ConfigurationTableau = {
    donnees: ModeleDeMesure[];
    configurationRecherche: { champsRecherche: string[] };
    configurationFiltrage: ConfigurationFiltrage;
  };

  const idsServicesAssociesAleatoires = () =>
    Array.from({ length: Math.floor(Math.random() * 4) + 1 }, () =>
      crypto.randomUUID()
    );

  const listeModeleMesuresGenerales = derived(
    [modelesMesureGenerale, mesuresAvecServicesAssociesStore],
    ([$mMG, $mASAS]) =>
      Object.values($mMG).map((m) => ({
        ...m,
        idsServicesAssocies: modeVisiteGuidee
          ? idsServicesAssociesAleatoires()
          : $mASAS[m.id],
        type: 'generale' as ModeleDeMesure['type'],
      }))
  );

  const categoriesFiltragePourMesuresGenerales = derived(
    storeVersionsDeService,
    ($s) => {
      const categoriesFiltrage = [
        groupeReferentiel,
        groupeCategorie,
        groupeReferentielsExternes,
      ];

      if ($s.versionSelectionnee === 'v2')
        categoriesFiltrage.push(groupeThematique);

      return categoriesFiltrage;
    }
  );

  const itemsFiltragePourMesuresGenerales = derived(
    storeVersionsDeService,
    ($s) => {
      const items = [
        ...itemsFiltrageReferentiel,
        ...itemsFiltrageCategories,
        ...itemsFiltrageReferentielsExternes,
      ];

      if ($s.versionSelectionnee === 'v2')
        items.push(...itemsFiltrageThematiques);

      return items;
    }
  );

  const listeModelesMesureSpecifique = derived(modelesMesureSpecifique, ($s) =>
    $s.map((m) => ({
      ...m,
      referentiel: Referentiel.SPECIFIQUE,
      type: 'specifique' as ModeleDeMesure['type'],
    }))
  );

  const filtreSurReferentielExterne = (
    donnee: object,
    referentielsSelectionnes: string[]
  ) => {
    // Le 'donnee' est envoyé par <Tableau.svelte>, via un mécanisme de prédicat.
    // De notre côté, on sait que c'est un record { ReCyf: […], ISO2700x: […] … }
    const d = donnee as Record<ReferentielExterne, []>;
    const mesuresRecyf = d?.ReCyf ?? [];
    const mesuresISO = d?.ISO2700X ?? [];
    const mesuresAE = d?.AE2690 ?? [];
    const mesuresCyFun = d?.CyFun23 ?? [];
    return (
      (mesuresRecyf.length > 0 && referentielsSelectionnes.includes('ReCyf')) ||
      (mesuresISO.length > 0 &&
        referentielsSelectionnes.includes('ISO2700X')) ||
      (mesuresAE.length > 0 && referentielsSelectionnes.includes('AE2690')) ||
      (mesuresCyFun.length > 0 && referentielsSelectionnes.includes('CyFun23'))
    );
  };

  let configurationTableau: ConfigurationTableau = $derived.by(() => {
    let config = {
      donnees: [],
      configurationRecherche: { champsRecherche: [] },
      configurationFiltrage: {
        options: { categories: [], items: [], predicats: {} },
      },
    } as ConfigurationTableau;

    if (ongletActif === 'generales') {
      config.donnees = $listeModeleMesuresGenerales;
      config.configurationRecherche.champsRecherche = [
        'description',
        'identifiantNumerique',
      ];
      config.configurationFiltrage.options = {
        categories: $categoriesFiltragePourMesuresGenerales,
        items: $itemsFiltragePourMesuresGenerales,
        predicats: {
          referentielsExternes: (
            referentielsSelectionnes: string[],
            donnee: object
          ) => filtreSurReferentielExterne(donnee, referentielsSelectionnes),
        },
      };
    } else if (ongletActif === 'specifiques') {
      config.donnees = $listeModelesMesureSpecifique;
      config.configurationRecherche.champsRecherche = ['description'];
      config.configurationFiltrage.options = {
        categories: [groupeCategorie],
        items: [...itemsFiltrageCategories],
        predicats: {},
      };
    } else if (ongletActif === 'toutes') {
      config.donnees = [
        ...$listeModeleMesuresGenerales,
        ...$listeModelesMesureSpecifique,
      ];
      config.configurationRecherche.champsRecherche = [
        'description',
        'identifiantNumerique',
      ];
      config.configurationFiltrage.options = {
        categories: $categoriesFiltragePourMesuresGenerales,
        items: [
          ...$itemsFiltragePourMesuresGenerales,
          {
            libelle: 'Mesures ajoutées',
            valeur: Referentiel.SPECIFIQUE,
            idCategorie: 'referentiel',
          },
        ],
        predicats: {
          referentielsExternes: (
            referentielsSelectionnes: string[],
            donnee: object
          ) => filtreSurReferentielExterne(donnee, referentielsSelectionnes),
        },
      };
    }
    config.donnees = seulementCellesDeLaVersion(
      config.donnees,
      $storeVersionsDeService.versionSelectionnee
    );
    return config;
  });

  let recherche = $state('');
  let idsModelesSelectionnes: string[] = $state([]);
  let filtrage: Record<string, string[]> = $state({});

  const videLaSelection = () => {
    idsModelesSelectionnes = [];
  };

  const changeOnglet = (nouvelOnglet: OngletListeMesures) => {
    ongletActif = nouvelOnglet;
    videLaSelection();
  };

  const changeVersion = (nouvelleVersion: VersionService) => {
    $storeVersionsDeService.versionSelectionnee = nouvelleVersion;
    videLaSelection();
  };

  const changeRecherche = (nouvelleRecherche: string) => {
    recherche = nouvelleRecherche;
    videLaSelection();
  };

  const changeFiltrage = (nouveauFiltrage: Record<string, string[]>) => {
    filtrage = nouveauFiltrage;
    videLaSelection();
  };

  const effaceRechercheEtFiltres = () => {
    changeRecherche('');
    changeFiltrage({});
  };

  let lignes = $derived(
    filtreDonnees(
      configurationTableau.donnees.map((d) => ({
        ...d,
        idPourDOM: d.id.replaceAll('.', '-'),
      })),
      {
        recherche,
        champsRecherche:
          configurationTableau.configurationRecherche.champsRecherche,
        filtrage,
        predicats: configurationTableau.configurationFiltrage.options.predicats,
      }
    )
  );

  let idsLignesNonSelectionnables = $derived.by(() => {
    const modifiables = idsModelesModifiables($servicesAvecMesuresAssociees);
    return lignes.map(({ id }) => id).filter((id) => !modifiables.has(id));
  });

  let colonnes = $derived([
    { key: 'description', label: 'Intitulé de la mesure', multiline: true },
    { key: 'servicesAssocies', label: 'Services associés' },
    ...(ongletActif !== 'specifiques'
      ? [{ key: 'servicesStatutADefinir', label: 'Statut à définir' }]
      : []),
    { key: 'actions', label: 'Action' },
  ]);

  const estModeleMesureGenerale = (
    modeleMesure: ModeleDeMesure
  ): modeleMesure is Extract<ModeleDeMesure, { type: 'generale' }> =>
    modeleMesure.type === 'generale';

  const afficheDetailServiceAssocies = async (modeleMesure: ModeleDeMesure) =>
    modaleDetailsMesure?.affiche(modeleMesure, { cellesSansStatut: false });

  const afficheDetailServiceAssociesSansStatut = async (
    modeleMesure: ModeleDeMesure
  ) => modaleDetailsMesure?.affiche(modeleMesure, { cellesSansStatut: true });

  const afficheTiroirTagsDuModele = (
    idModele: string,
    revientAuTiroirDeLaMesure: () => void
  ) => {
    tiroirStore.afficheContenu(TiroirTagsModelesMesure, {
      idsModelesSelectionnes: [idModele],
      onTermine: revientAuTiroirDeLaMesure,
    });
  };

  const afficheTiroirModificationMultipleMesuresGenerales = (
    modeleMesure: ModeleDeMesure
  ) => {
    const onAjouteDesTags = () =>
      afficheTiroirTagsDuModele(modeleMesure.id, () =>
        afficheTiroirModificationMultipleMesuresGenerales(modeleMesure)
      );
    if (estModeleMesureGenerale(modeleMesure))
      tiroirStore.afficheContenu(TiroirModificationMultipleMesuresGenerales, {
        modeleMesureGenerale: modeleMesure,
        statuts,
        onAjouteDesTags,
      });
  };

  const afficheTiroirAjout = () => {
    changeOnglet('specifiques');
    tiroirStore.afficheContenu(TiroirAjoutModeleMesureSpecifique, {
      categories,
      statuts,
      referentielTypesService: typesService,
    });
  };

  const afficheTiroirTeleversement = () => {
    changeOnglet('specifiques');
    tiroirStore.afficheContenu(TiroirTeleversementModeleMesureSpecifique, {
      capaciteAjoutDeMesure,
    });
  };

  const afficheTiroirModificationModeleMesureSpecifique = (
    modele: ModeleDeMesure
  ) => {
    tiroirStore.afficheContenu(TiroirConfigurationModeleMesureSpecifique, {
      categories,
      statuts,
      modeleMesure: modele,
      referentielTypesService: typesService,
      ongletActif: 'info',
      onAjouteDesTags: () =>
        afficheTiroirTagsDuModele(modele.id, () =>
          afficheTiroirModificationModeleMesureSpecifique(modele)
        ),
    });
  };

  const ouvreTiroirEdition = (modeleMesure: ModeleDeMesure) => {
    if (modeleMesure.type === 'specifique') {
      afficheTiroirModificationModeleMesureSpecifique(modeleMesure);
    } else {
      afficheTiroirModificationMultipleMesuresGenerales(modeleMesure);
    }
  };

  let nombresMesuresPourOnglets = $derived({
    mesuresGenerales: Object.values($modelesMesureGenerale).filter(
      (m) =>
        m.versionReferentiel === $storeVersionsDeService.versionSelectionnee
    ).length,
    mesureSpecifiques: $modelesMesureSpecifique.length,
  });

  let onglets = $derived([
    {
      id: 'toutes',
      label: 'Toutes les mesures',
      nombre:
        nombresMesuresPourOnglets.mesuresGenerales +
        nombresMesuresPourOnglets.mesureSpecifiques,
    },
    {
      id: 'generales',
      label: 'Les mesures ANSSI & CNIL',
      nombre: nombresMesuresPourOnglets.mesuresGenerales,
    },
    {
      id: 'specifiques',
      label: 'Mes mesures ajoutées',
      nombre: nombresMesuresPourOnglets.mesureSpecifiques,
    },
  ]);

  let indexOngletActif = $derived(valeursOnglets.indexOf(ongletActif));

  const servicesAssociesSansStatut = (modeleMesure: ModeleDeMesure) =>
    $servicesAvecMesuresAssociees
      .filter((s) => !!modeleMesure?.idsServicesAssocies?.includes(s?.id))
      .filter(
        (s) =>
          (modeleMesure.type === 'generale' &&
            !s.mesuresAssociees[modeleMesure.id]?.statut) ||
          (modeleMesure.type === 'specifique' &&
            !s.mesuresSpecifiques.find((m) => m.idModele === modeleMesure.id)
              ?.statut)
      );
</script>

<Toaster />

<ModaleRapportModification
  referentielStatuts={statuts}
  referentielTypesService={typesService}
/>

<ModaleDetailsMesure
  bind:this={modaleDetailsMesure}
  {categories}
  referentielStatuts={statuts}
  referentielTypesService={typesService}
/>

{#if utilisateurEstAdmin && !$servicesAvecMesuresAssocieesEnCoursDeChargement}
  <EncartApplicationMesuresAServices referentielTypesService={typesService} />
{/if}

<div class="conteneur-tableau">
  <div class="filtres">
    <BarreDeRecherche bind:recherche={() => recherche, changeRecherche} />
    <ListeDeroulanteRiche
      bind:valeursSelectionnees={() => filtrage, changeFiltrage}
      id="filtres-tableau"
      libelle="Filtrer"
      options={configurationTableau.configurationFiltrage.options}
    />
    <ActionsComplementaires
      onajouterunemesureclick={afficheTiroirAjout}
      onteleverserdesmesuresclick={afficheTiroirTeleversement}
      {capaciteAjoutDeMesure}
      bind:afficherReferentielsExternes
    />
  </div>
  <dsfr-tabs
    {@attach empecheLeDefilementDesOnglets}
    tabs={onglets}
    aria-label="Types de mesures"
    active-tab-index={indexOngletActif}
    ontabchanged={(e: CustomEvent<{ index: number }>) =>
      changeOnglet(valeursOnglets[e.detail.index])}
  >
    {#each onglets as onglet, i (onglet.id)}
      <div slot="tab-{i + 1}">
        <TitreOngletDSFR
          active={i === indexOngletActif}
          libelle={onglet.label}
          libellePastille={onglet.nombre.toString()}
        />
      </div>
    {/each}
    <div slot="panel-{indexOngletActif + 1}">
      {#if ongletActif === 'specifiques' && configurationTableau.donnees.length === 0}
        <TableauVideMesuresSpecifiques
          {statuts}
          {categories}
          {typesService}
          {capaciteAjoutDeMesure}
        />
      {:else}
        {#if $storeVersionsDeService.plusieursVersionsDeService}
          <FiltreSurV1V2
            bind:value={
              () => $storeVersionsDeService.versionSelectionnee, changeVersion
            }
          />
        {/if}
        {#if lignes.length === 0}
          <TableauVideAucunResultat onclick={effaceRechercheEtFiltres} />
        {:else}
          {#if $featureFlags.avecTagsMesures}
            <OutilTaguerMesures {idsModelesSelectionnes} />
          {/if}
          <dsfr-table
            caption="Liste de mesures"
            no-caption
            rich
            columns={colonnes}
            rows={lignes}
            row-key="id"
            selectable={$featureFlags.avecTagsMesures || undefined}
            select-all={$featureFlags.avecTagsMesures || undefined}
            selected-row-keys={JSON.stringify(idsModelesSelectionnes)}
            disabled-row-keys={JSON.stringify(idsLignesNonSelectionnables)}
            onselectionchanged={(e: CustomEvent<{ keys: string[] }>) =>
              (idsModelesSelectionnes = e.detail.keys)}
          >
            {#each lignes as donnee, i (donnee.idPourDOM)}
              {const aDesServicesAssocies = $derived(
                donnee.idsServicesAssocies?.length > 0
              )}
              {const typeMesure = $derived(donnee.type)}
              {const cliquable = $derived(
                typeMesure === 'specifique' || aDesServicesAssocies
              )}
              {const cibleLigne = $derived(
                cibleDeVisiteGuidee(ciblage().celluleLigneListeMesures(i).id())
              )}
              <div
                slot="cell:description:{i}"
                class="description-mesure"
                class:cliquable
                role="button"
                tabindex="0"
                onkeypress={() => cliquable && ouvreTiroirEdition(donnee)}
                onclick={() => cliquable && ouvreTiroirEdition(donnee)}
                {@attach cibleLigne}
              >
                <span>{donnee.description}</span>
                {#if afficherReferentielsExternes && donnee.referentielsExternes}
                  <EncartReferentielsExternes
                    donnees={donnee.referentielsExternes}
                  />
                {/if}
                <div class="conteneur-cartouches">
                  <CartoucheReferentiel referentiel={donnee.referentiel} />
                  <CartoucheCategorieMesure categorie={donnee.categorie} />
                  {#if donnee.thematique}
                    <CartoucheThematique thematique={donnee.thematique} />
                  {/if}
                  <CartoucheIdentifiantMesure
                    identifiant={donnee.identifiantNumerique}
                  />
                </div>
                <TagsDuModele idModele={donnee.id} />
              </div>
              <div
                slot="cell:servicesAssocies:{i}"
                class="services-associes"
                {@attach cibleLigne}
              >
                {#if $servicesAvecMesuresAssocieesEnCoursDeChargement}
                  <Loader />
                {:else if aDesServicesAssocies}
                  <Bouton
                    type="lien-dsfr"
                    titre={`${donnee.idsServicesAssocies.length} ${
                      donnee.idsServicesAssocies.length > 1
                        ? 'services'
                        : 'service'
                    }`}
                    onclick={async () => {
                      await afficheDetailServiceAssocies(donnee);
                    }}
                  />
                {:else}
                  <span class="aucun-service">Aucun</span>
                {/if}
              </div>
              {#if ongletActif !== 'specifiques'}
                {const servicesSansStatut = $derived(
                  servicesAssociesSansStatut(donnee)
                )}
                <div
                  slot="cell:servicesStatutADefinir:{i}"
                  class="services-associes"
                  {@attach cibleLigne}
                >
                  {#if $servicesAvecMesuresAssocieesEnCoursDeChargement}
                    <Loader />
                  {:else if aDesServicesAssocies && servicesSansStatut.length > 0}
                    <Bouton
                      type="lien-dsfr"
                      titre="{servicesSansStatut.length} {singulierPluriel(
                        'service',
                        'services',
                        servicesSansStatut.length
                      )}"
                      onclick={async () => {
                        await afficheDetailServiceAssociesSansStatut(donnee);
                      }}
                    />
                  {:else if aDesServicesAssocies}
                    <span class="aucun-service">Aucun</span>
                  {:else}
                    <span class="aucun-service">-</span>
                  {/if}
                </div>
              {/if}
              <div slot="cell:actions:{i}" {@attach cibleLigne}>
                {#if typeMesure === 'generale'}
                  <Bouton
                    titre="Configurer"
                    type="secondaire"
                    taille="petit"
                    icone="configuration"
                    actif={aDesServicesAssocies}
                    onclick={() => {
                      afficheTiroirModificationMultipleMesuresGenerales(donnee);
                    }}
                  />
                {:else if typeMesure === 'specifique'}
                  <Bouton
                    titre="Configurer"
                    type="secondaire"
                    taille="petit"
                    icone="configuration"
                    onclick={() => {
                      afficheTiroirModificationModeleMesureSpecifique(donnee);
                    }}
                  />
                {/if}
              </div>
            {/each}
          </dsfr-table>
        {/if}
      {/if}
    </div>
  </dsfr-tabs>
</div>

<style lang="scss">
  :global(#liste-mesures) {
    text-align: left;
    width: 100%;
    max-width: 1200px;
    margin: 32px 0;
  }

  .conteneur-tableau {
    display: flex;
    flex-direction: column;
    gap: 24px;
  }

  .filtres {
    display: flex;
    flex-direction: row;
    gap: 12px;
  }

  .description-mesure.cliquable {
    cursor: pointer;

    &:hover > span {
      color: var(--bleu-mise-en-avant);
    }
  }

  .conteneur-cartouches {
    align-items: center;
  }

  .description-mesure {
    display: flex;
    flex-direction: column;
    gap: 8px;

    span {
      font-size: 0.875rem;
      font-weight: bold;
      line-height: 1.5rem;
    }

    div {
      display: flex;
      flex-direction: row;
      flex-wrap: wrap;
      gap: 8px;
    }
  }

  .services-associes {
    color: var(--gris-fonce);
    white-space: normal;
  }
</style>
