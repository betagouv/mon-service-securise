<script lang="ts">
  import type { IdCategorie } from './tableauDesMesures.d';
  import type { ReferentielPriorite } from '../ui/types.d';
  import type { VersionService } from '../../../src/modeles/versionService';
  import MenuFiltres from './filtres/MenuFiltres.svelte';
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
  <div class="conteneur-recherche">
    <img
      src="/statique/assets/images/icone_recherche.svg"
      alt="Icône de recherche"
    />
    <input
      type="search"
      id="recherche"
      bind:value={$rechercheTextuelle}
      placeholder="Rechercher par intitulé, description, ID, responsable"
    />
  </div>
  <MenuFiltres
    {categories}
    {priorites}
    {versionService}
    {onSupprimeFiltres}
    {afficheReferentielsExterne}
  />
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

  .conteneur-recherche {
    border: 1px solid var(--liseres-fonce);
    display: flex;
    gap: 6px;
    border-radius: 4px;
    color: var(--texte-clair);
    width: 410px;
    padding: 6px;
  }

  #recherche {
    border: none;
    flex: 1;
    font-family: 'Marianne';
    padding: 0;
  }

  dsfr-toggle {
    margin-left: auto;
    white-space: nowrap;
  }
</style>
