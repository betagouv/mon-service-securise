<script lang="ts">
  import { onMount } from 'svelte';
  import Loader from '../ui/Loader.svelte';
  import { lisTagsDetailles, type TagDetaille } from './api/tagsMesures.api';
  import ModaleSuppressionTag from './ModaleSuppressionTag.svelte';
  import ModaleRenommageTag from './ModaleRenommageTag.svelte';
  import { singulierPluriel } from '../outils/string';
  import ModaleServicesDuTag from './ModaleServicesDuTag.svelte';
  import type {
    ReponseApiServices,
    Service,
  } from '../tableauDeBord/tableauDeBord.d';

  let tags = $state.raw<TagDetaille[]>([]);
  let services = $state.raw<Service[]>([]);
  let enCoursChargement = $state(true);

  const lisServices = async () =>
    (await axios.get<ReponseApiServices>('/api/services')).data.services;

  onMount(async () => {
    [tags, services] = await Promise.all([lisTagsDetailles(), lisServices()]);
    enCoursChargement = false;
  });

  let tagAConsulter = $state<TagDetaille | null>(null);
  let tagARenommer = $state<TagDetaille | null>(null);
  let tagASupprimer = $state<TagDetaille | null>(null);

  const rechargeTags = async () => {
    tags = await lisTagsDetailles();
  };

  const retireTag = (supprime: TagDetaille) => {
    tags = tags.filter((t) => t.tag !== supprime.tag);
  };
</script>

{#if enCoursChargement}
  <div class="conteneur-loader">
    <Loader />
  </div>
{:else}
  <dsfr-table
    columns={[
      { key: 'libelle', label: 'Nom du tag' },
      { key: 'mesures', label: 'Mesures' },
      { key: 'services', label: 'Services' },
      { key: 'actions', label: 'Actions' },
    ]}
    rows={tags}
    rich
    multiline
  >
    {#each tags as tag, i (tag)}
      <div slot="cell:libelle:{i}">
        <dsfr-tag label={tag.tag} type="default" size="sm"></dsfr-tag>
      </div>
      <div slot="cell:mesures:{i}">
        {singulierPluriel(
          '1 mesure',
          `${tag.nombreMesures} mesures`,
          tag.nombreMesures
        )}
      </div>
      <div slot="cell:services:{i}">
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
        <dsfr-link
          label={singulierPluriel(
            '1 service',
            `${tag.idServices.length} services`,
            tag.idServices.length
          )}
          href="#"
          size="sm"
          onclick={(e: MouseEvent) => {
            e.preventDefault();
            tagAConsulter = tag;
          }}
        ></dsfr-link>
      </div>
      <div slot="cell:actions:{i}" class="conteneur-actions">
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
        <dsfr-button
          label="Renommer"
          kind="secondary"
          size="sm"
          type="button"
          onclick={() => (tagARenommer = tag)}
        ></dsfr-button>
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
        <dsfr-button
          label="Supprimer"
          kind="tertiary-no-outline"
          size="sm"
          type="button"
          onclick={() => (tagASupprimer = tag)}
        ></dsfr-button>
      </div>
    {/each}
  </dsfr-table>
{/if}

<ModaleRenommageTag
  tag={tagARenommer}
  onRenomme={rechargeTags}
  onFerme={() => (tagARenommer = null)}
/>

<ModaleServicesDuTag
  tag={tagAConsulter}
  {services}
  onFerme={() => (tagAConsulter = null)}
/>

<ModaleSuppressionTag
  tag={tagASupprimer}
  onSupprime={retireTag}
  onFerme={() => (tagASupprimer = null)}
/>

<style lang="scss">
  .conteneur-loader {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
  }

  .conteneur-actions {
    display: flex;
    align-items: center;
    gap: 8px;

    dsfr-button {
      white-space: nowrap;
    }
  }
</style>
