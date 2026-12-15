<script lang="ts">
  import type { IdCategorie } from './tableauDesMesures.d';
  import type { ReferentielPriorite } from '../ui/types.d';
  import type { VersionService } from '../../../src/modeles/versionService';
  import MenuFiltres from './filtres/MenuFiltres.svelte';
  import NombreResultatsFiltres from './filtres/NombreResultatsFiltres.svelte';
  import BarreDeRecherche from '../ui/BarreDeRecherche.svelte';
  import { rechercheTextuelle } from './stores/rechercheTextuelle.store';
  import { rechercheParReferentielExterne } from './stores/rechercheParReferentielExterne.store';

  interface Props {
    categories: Record<IdCategorie, string>;
    priorites: ReferentielPriorite;
    versionService: VersionService;
    afficheReferentielsExterne: boolean;
    onSupprimeFiltres: () => void;
  }

  let {
    categories,
    priorites,
    versionService,
    afficheReferentielsExterne = $bindable(),
    onSupprimeFiltres,
  }: Props = $props();
</script>

<div class="barre-filtres">
  <BarreDeRecherche
    bind:recherche={$rechercheTextuelle}
    placeholder="Rechercher"
  />
  <MenuFiltres
    {categories}
    {priorites}
    {versionService}
    {onSupprimeFiltres}
    {afficheReferentielsExterne}
  />
  <NombreResultatsFiltres />
  {#if versionService === 'v2'}
    <dsfr-toggle
      label="Afficher les référentiels d'exigences associés"
      id="affiche-referentiels-externes"
      onvaluechanged={async (e: CustomEvent<boolean>) => {
        $rechercheParReferentielExterne = [];
        afficheReferentielsExterne = e.detail;
      }}
    ></dsfr-toggle>
  {/if}
</div>

<style>
  .barre-filtres {
    display: flex;
    flex-direction: row;
    gap: 16px;
    align-items: center;
    margin-bottom: 32px;
  }

  dsfr-toggle {
    margin-left: auto;
    white-space: nowrap;
  }
</style>
