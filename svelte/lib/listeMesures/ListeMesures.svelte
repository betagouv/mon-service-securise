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
  import Tableau from '../ui/Tableau.svelte';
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
  import { modaleRapportStore } from './modificationStatutPrecision/rapport/modaleRapport.store';
  import Loader from '../ui/Loader.svelte';
  import Toaster from '../ui/Toaster.svelte';
  import { modelesMesureSpecifique } from '../ui/stores/modelesMesureSpecifique.store';
  import type {
    CapaciteAjoutDeMesure,
    ListeMesuresProps,
    ModeleDeMesure,
  } from './listeMesures.d';
  import Onglets from '../ui/Onglets.svelte';
  import TiroirAjoutModeleMesureSpecifique from './mesureSpecifique/ajout/TiroirAjoutModeleMesureSpecifique.svelte';
  import TiroirConfigurationModeleMesureSpecifique from './mesureSpecifique/configuration/TiroirConfigurationModeleMesureSpecifique.svelte';
  import TiroirTeleversementModeleMesureSpecifique from './televersement/TiroirTeleversementModeleMesureSpecifique.svelte';
  import TableauVideMesuresSpecifiques from './mesureSpecifique/TableauVideMesuresSpecifiques.svelte';
  import FiltreSurV1V2 from './FiltreSurV1V2.svelte';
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
  import ListeTags from '../ui/ListeTags.svelte';
  import { featureFlags } from '../ui/stores/featureFlags.store';
  import {
    complementDeCouverture,
    couvertureParModele,
  } from './tags/couvertureTags';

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

  let couvertureDesTags = $derived(
    couvertureParModele($servicesAvecMesuresAssociees)
  );

  const tagsDuModele = (idModele: string) =>
    couvertureDesTags[idModele]?.map((couverture) => ({
      tag: couverture.tag,
      complement: complementDeCouverture(couverture),
    })) ?? [];

  const estModeleMesureGenerale = (
    modeleMesure: ModeleDeMesure
  ): modeleMesure is Extract<ModeleDeMesure, { type: 'generale' }> =>
    modeleMesure.type === 'generale';

  const afficheDetailServiceAssocies = async (modeleMesure: ModeleDeMesure) =>
    modaleDetailsMesure?.affiche(modeleMesure, { cellesSansStatut: false });

  const afficheDetailServiceAssociesSansStatut = async (
    modeleMesure: ModeleDeMesure
  ) => modaleDetailsMesure?.affiche(modeleMesure, { cellesSansStatut: true });

  const afficheTiroirModificationMultipleMesuresGenerales = (
    modeleMesure: ModeleDeMesure
  ) => {
    if (estModeleMesureGenerale(modeleMesure))
      tiroirStore.afficheContenu(TiroirModificationMultipleMesuresGenerales, {
        modeleMesureGenerale: modeleMesure,
        statuts,
      });
  };

  const afficheTiroirAjout = () => {
    ongletActif = 'specifiques';
    tiroirStore.afficheContenu(TiroirAjoutModeleMesureSpecifique, {
      categories,
      statuts,
      referentielTypesService: typesService,
    });
  };

  const afficheTiroirTeleversement = () => {
    ongletActif = 'specifiques';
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
  onClose={() => modaleRapportStore.metEnAvantMesureApresModification()}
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

<Tableau
  colonnes={[
    { cle: 'description', libelle: 'Intitulé de la mesure' },
    { cle: 'servicesAssocies', libelle: 'Services associés' },
    ...(ongletActif !== 'specifiques'
      ? [{ cle: 'servicesStatutADefinir', libelle: 'Statut de la mesure' }]
      : []),
    { cle: 'actions', libelle: 'Action' },
  ]}
  donnees={configurationTableau.donnees.map((d) => ({
    ...d,
    idPourDOM: d.id.replaceAll('.', '-'),
  }))}
  configurationRecherche={configurationTableau.configurationRecherche}
  configurationFiltrage={configurationTableau.configurationFiltrage}
  champIdentifiantLigne="idPourDOM"
  composantTableauVide={ongletActif === 'specifiques' &&
  configurationTableau.donnees.length === 0
    ? {
        composant: TableauVideMesuresSpecifiques,
        props: { statuts, categories, typesService, capaciteAjoutDeMesure },
      }
    : undefined}
>
  {#snippet barre_action_dans_thead()}
    {#if $storeVersionsDeService.plusieursVersionsDeService}
      <FiltreSurV1V2 bind:value={$storeVersionsDeService.versionSelectionnee} />
    {/if}
  {/snippet}
  {#snippet actionsComplementaires()}
    <ActionsComplementaires
      onajouterunemesureclick={afficheTiroirAjout}
      onteleverserdesmesuresclick={afficheTiroirTeleversement}
      {capaciteAjoutDeMesure}
      bind:afficherReferentielsExternes
    />
  {/snippet}

  {#snippet onglets()}
    <div>
      <Onglets
        bind:ongletActif
        onglets={[
          {
            id: 'toutes',
            label: 'Toutes les mesures',
            badge:
              nombresMesuresPourOnglets.mesuresGenerales +
              nombresMesuresPourOnglets.mesureSpecifiques,
          },
          {
            id: 'generales',
            label: 'Les mesures ANSSI & CNIL',
            badge: nombresMesuresPourOnglets.mesuresGenerales,
          },
          {
            id: 'specifiques',
            label: 'Mes mesures ajoutées',
            badge: nombresMesuresPourOnglets.mesureSpecifiques,
          },
        ]}
      />
    </div>
  {/snippet}
  {#snippet cellule({ donnee, colonne })}
    {@const aDesServicesAssocies = donnee.idsServicesAssocies?.length > 0}
    {@const typeMesure = donnee.type}
    {@const cliquable = typeMesure === 'specifique' || aDesServicesAssocies}
    {#if colonne.cle === 'description'}
      <div
        class="description-mesure"
        class:cliquable
        role="button"
        tabindex="0"
        onkeypress={() => cliquable && ouvreTiroirEdition(donnee)}
        onclick={() => cliquable && ouvreTiroirEdition(donnee)}
      >
        <span>{donnee.description}</span>
        {#if afficherReferentielsExternes && donnee.referentielsExternes}
          <EncartReferentielsExternes donnees={donnee.referentielsExternes} />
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
        {#if $featureFlags.avecTagsMesures && tagsDuModele(donnee.id).length > 0}
          <ListeTags tags={tagsDuModele(donnee.id)} />
        {/if}
      </div>
    {:else if colonne.cle === 'servicesAssocies'}
      <div class="services-associes">
        {#if $servicesAvecMesuresAssocieesEnCoursDeChargement}
          <Loader />
        {:else if aDesServicesAssocies}
          Cette mesure est associée à
          <Bouton
            type="lien-dsfr"
            titre={`${donnee.idsServicesAssocies.length} ${
              donnee.idsServicesAssocies.length > 1 ? 'services' : 'service'
            }`}
            onclick={async () => {
              await afficheDetailServiceAssocies(donnee);
            }}
          />
        {:else}
          <span class="aucun-service">Aucun service associé</span>
        {/if}
      </div>
    {:else if colonne.cle === 'servicesStatutADefinir'}
      {@const servicesSansStatut = servicesAssociesSansStatut(donnee)}
      <div class="services-associes">
        {#if $servicesAvecMesuresAssocieesEnCoursDeChargement}
          <Loader />
        {:else if aDesServicesAssocies && servicesSansStatut.length > 0}
          Statut à définir sur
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
          <span class="aucun-service">Statut défini sur tous les services</span>
        {:else}
          <span class="aucun-service">-</span>
        {/if}
      </div>
    {:else if colonne.cle === 'actions'}
      {#if typeMesure === 'generale'}
        <Bouton
          titre="Configurer la mesure"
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
          titre="Configurer la mesure"
          type="secondaire"
          taille="petit"
          icone="configuration"
          onclick={() => {
            afficheTiroirModificationModeleMesureSpecifique(donnee);
          }}
        />
      {/if}
    {/if}
  {/snippet}
</Tableau>

<style lang="scss">
  :global(#liste-mesures) {
    text-align: left;
    width: 100%;
    max-width: 1200px;
    margin: 32px 0;
  }

  :global(#liste-mesures tr:has(.description-mesure.cliquable:hover)) {
    box-shadow: 0 12px 16px 0 rgba(0, 121, 208, 0.12);
    cursor: pointer;
    color: var(--bleu-mise-en-avant);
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
      gap: 8px;
    }
  }

  .services-associes {
    color: var(--gris-fonce);
    white-space: nowrap;
  }

  :global(tr.met-en-avant) {
    animation: montre-ligne 2s ease-out 0.5s;
  }

  @keyframes montre-ligne {
    0% {
      background-color: inherit;
    }
    40% {
      background-color: var(--fond-bleu-pale);
    }
    60% {
      background-color: var(--fond-bleu-pale);
    }
    100% {
      background-color: inherit;
    }
  }
</style>
