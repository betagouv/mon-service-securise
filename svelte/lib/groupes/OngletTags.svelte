<script lang="ts">
  import { onMount } from 'svelte';
  import Loader from '../ui/Loader.svelte';
  import { lisTagsDetailles, type TagDetaille } from './api/tagsMesures.api';

  let tags = $state.raw<TagDetaille[]>([]);
  let enCoursChargement = $state(true);

  onMount(async () => {
    tags = await lisTagsDetailles();
    enCoursChargement = false;
  });

  const accorde = (nombre: number, singulier: string, pluriel: string) =>
    `${nombre} ${nombre > 1 ? pluriel : singulier}`;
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
        {accorde(tag.nombreMesures, 'mesure', 'mesures')}
      </div>
      <div slot="cell:services:{i}">
        <dsfr-link
          label={accorde(tag.idServices.length, 'service', 'services')}
          href="#"
          size="sm"
        ></dsfr-link>
      </div>
      <div slot="cell:actions:{i}" class="conteneur-actions">
        <dsfr-button label="Renommer" kind="secondary" size="sm" type="button"
        ></dsfr-button>
        <dsfr-button
          label="Supprimer"
          kind="tertiary-no-outline"
          size="sm"
          type="button"
        ></dsfr-button>
      </div>
    {/each}
  </dsfr-table>
{/if}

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
