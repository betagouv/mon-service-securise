<script lang="ts">
  import Toaster from '../ui/Toaster.svelte';
  import TitreOngletDSFR from '../ui/TitreOngletDSFR.svelte';
  import type { GroupesProps } from './groupes.d';
  import OngletServices from './OngletServices.svelte';
  import OngletEntites from './OngletEntites.svelte';
  import { featureFlags } from '../ui/stores/featureFlags.store';
  import type { Component } from 'svelte';
  import OngletTags from './OngletTags.svelte';

  let { avecGroupesEntites }: GroupesProps = $props();

  const tabs = $derived.by(() => {
    const tab = (id: string, label: string, composant: Component) => {
      return { id, label, composant };
    };

    const resultat = [tab('services', 'Groupes de services', OngletServices)];

    if (avecGroupesEntites)
      resultat.push(tab('entites', "Groupes d'entités", OngletEntites));

    if ($featureFlags.avecTagsMesures)
      resultat.push(tab('tags', 'Tags de mesures', OngletTags));

    return resultat;
  });

  let idTabActive = $state(0);
  const elementsAOrganiser = $derived(
    avecGroupesEntites ? 'vos services et vos entités' : 'vos services'
  );
</script>

<h1>
  Mes groupes
  {#if $featureFlags.avecTagsMesures}
    et tags
  {/if}
</h1>

<p class="introduction">
  {#if $featureFlags.avecTagsMesures}
    Classez vos services en groupes et créez des tags pour retrouver vos mesures
    de sécurité. Vos tags sont partagés entre tous vos services.
  {:else}
    Organisez {elementsAOrganiser} en groupes pour faciliter leur classement et leur
    gestion.
  {/if}
</p>

<dsfr-tabs
  {tabs}
  activeTabIndex={idTabActive}
  ontabchanged={(e: CustomEvent<{ index: number }>) =>
    (idTabActive = e.detail.index)}
>
  {#each tabs as tab, index (tab.id)}
    <div slot="tab-{index + 1}">
      <TitreOngletDSFR active={idTabActive === index} libelle={tab.label} />
    </div>
  {/each}
  {#each tabs as tab, index (tab.id)}
    {const Onglet = $derived(tab.composant)}
    <div slot="panel-{index + 1}">
      <Onglet />
    </div>
  {/each}
</dsfr-tabs>

<Toaster />

<style lang="scss">
  :global(main:has(#conteneur-groupes)) {
    background: white;
    text-align: left;
    padding: 56px 0;
  }

  :global(#conteneur-groupes) {
    width: 792px;
  }

  h1 {
    color: #161616;
    font-size: 2rem;
    line-height: 2.5rem;
    margin: 0;
  }

  .introduction {
    color: #3a3a3a;
    font-size: 1.25rem;
    line-height: 2rem;
    margin: 16px 0;
    text-align: left;
  }

  dsfr-tabs {
    margin: 56px 0;
  }
</style>
