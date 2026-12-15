<script lang="ts">
  import { onMount } from 'svelte';
  import Loader from '../ui/Loader.svelte';
  import { toasterStore } from '../ui/stores/toaster.store';
  import {
    lisTagsDetailles,
    supprimeTag,
    type TagDetaille,
  } from './api/tagsMesures.api';

  let tags = $state.raw<TagDetaille[]>([]);
  let enCoursChargement = $state(true);

  onMount(async () => {
    tags = await lisTagsDetailles();
    enCoursChargement = false;
  });

  let enCoursSuppression = $state(false);

  const supprime = async (aSupprimer: TagDetaille) => {
    enCoursSuppression = true;
    try {
      await supprimeTag(aSupprimer);
      tags = tags.filter((t) => t.tag !== aSupprimer.tag);
      toasterStore.succes('Succès', 'Le tag a été supprimé.');
    } catch {
      toasterStore.erreur(
        'Erreur',
        "Le tag n'a pas pu être supprimé, veuillez réessayer."
      );
    } finally {
      enCoursSuppression = false;
    }
  };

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
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
        <dsfr-button
          label="Supprimer"
          kind="tertiary-no-outline"
          size="sm"
          type="button"
          disabled={enCoursSuppression}
          onclick={() => supprime(tag)}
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
