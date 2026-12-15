<script lang="ts">
  import {
    EtatEnregistrement,
    type IdCategorie,
    type IdService,
  } from './tableauDesMesures.d';
  import { tiroirStore } from '../ui/stores/tiroir.store';
  import TiroirAssociationModelesMesureSpecifiqueAuService from './mesuresSpecifiques/TiroirAssociationModelesMesureSpecifiqueAuService.svelte';
  import TiroirExportMesures from '../ui/tiroirs/TiroirExportMesures.svelte';
  import { singulierPluriel } from '../outils/string';
  import { featureFlags } from '../ui/stores/featureFlags.store';

  const { EnCours } = EtatEnregistrement;

  interface Props {
    etatEnregistrement: EtatEnregistrement;
    nombreMesuresSelectionnees: number;
    categories: Record<IdCategorie, string>;
    idService: IdService;
    avecReferentielsExternes: boolean;
    onAjouterMesure: () => void;
    onTaguerMesures: () => void;
  }

  let {
    etatEnregistrement,
    nombreMesuresSelectionnees,
    categories,
    avecReferentielsExternes,
    idService,
    onAjouterMesure,
    onTaguerMesures,
  }: Props = $props();

  const afficheTiroirAssociationModeles = () => {
    tiroirStore.afficheContenu(
      TiroirAssociationModelesMesureSpecifiqueAuService,
      { categories, idService }
    );
  };
</script>

<div class="actions">
  <span class="nombre-selection">
    {#if nombreMesuresSelectionnees > 0}
      {nombreMesuresSelectionnees}
      {singulierPluriel(
        'mesure sélectionnée',
        'mesures sélectionnées',
        nombreMesuresSelectionnees
      )}
    {/if}
  </span>
  <!-- svelte-ignore a11y_no_static_element_interactions, a11y_click_events_have_key_events -->
  <dsfr-button
    label="Ajouter une mesure"
    icon="add-line"
    icon-place="left"
    kind="tertiary-no-outline"
    has-icon
    disabled={etatEnregistrement === EnCours}
    onclick={onAjouterMesure}
  ></dsfr-button>
  <!-- svelte-ignore a11y_no_static_element_interactions, a11y_click_events_have_key_events -->
  <dsfr-button
    label="Ajouter depuis ma liste"
    icon="list-unordered"
    icon-place="left"
    kind="tertiary-no-outline"
    has-icon
    disabled={etatEnregistrement === EnCours}
    onclick={afficheTiroirAssociationModeles}
  ></dsfr-button>
  <!-- svelte-ignore a11y_no_static_element_interactions, a11y_click_events_have_key_events -->
  <dsfr-button
    label="Exporter"
    icon="file-download-line"
    icon-place="left"
    kind="tertiary-no-outline"
    has-icon
    onclick={() =>
      tiroirStore.afficheContenu(TiroirExportMesures, {
        idService,
        avecReferentielsExternes,
      })}
  ></dsfr-button>
  {#if $featureFlags.avecTagsMesures}
    <!-- svelte-ignore a11y_no_static_element_interactions, a11y_click_events_have_key_events -->
    <dsfr-button
      label="Taguer"
      icon="hashtag"
      icon-place="left"
      kind="tertiary-no-outline"
      has-icon
      disabled={nombreMesuresSelectionnees === 0}
      onclick={onTaguerMesures}
    ></dsfr-button>
  {/if}
  {#if etatEnregistrement === EnCours}
    <p class="enregistrement-en-cours">Enregistrement en cours ...</p>
  {/if}
</div>

<style>
  .enregistrement-en-cours {
    font-size: 1.1em;
    font-weight: 500;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #0c5c98;
  }

  .enregistrement-en-cours:before {
    content: '';
    display: flex;
    width: 24px;
    height: 24px;
    background-size: contain;
    background-repeat: no-repeat;
    background-image: url('/statique/assets/images/icone_enregistrement_en_cours.svg');
    animation: rotation 1s linear infinite;
  }

  @keyframes rotation {
    100% {
      transform: rotate(360deg);
    }
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 16px;
    margin-bottom: 24px;
  }

  .nombre-selection {
    margin-right: auto;
    font-size: 0.875rem;
    line-height: 1.5rem;
    color: #666666;
    white-space: nowrap;
  }

  .actions p {
    margin: 0;
  }
</style>
