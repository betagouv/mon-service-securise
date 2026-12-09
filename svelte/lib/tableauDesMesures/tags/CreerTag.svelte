<script lang="ts">
  import InputDSFR from '../../ui/InputDSFR.svelte';

  interface Props {
    enCreation: boolean;
    onSubmit: (tag: string) => void;
  }

  let { enCreation = $bindable(false), onSubmit }: Props = $props();

  let nomNouveauTag = $state('');

  const termineCreation = () => {
    enCreation = false;
    nomNouveauTag = '';
  };

  const creeLeTag = () => {
    onSubmit(nomNouveauTag.trim());
    termineCreation();
  };
</script>

{#if !enCreation}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <dsfr-button
    kind="secondary"
    has-icon
    icon="add-line"
    label="Créer un tag"
    onclick={() => (enCreation = true)}
  ></dsfr-button>
{:else}
  <div class="creation-tag">
    <InputDSFR
      id="nom-nouveau-tag"
      label="Nom du nouveau tag"
      bind:value={nomNouveauTag}
      maxlength={50}
    />
    <div class="actions-creation">
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <dsfr-button
        kind="tertiary-no-outline"
        label="Annuler"
        onclick={termineCreation}
      ></dsfr-button>
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <dsfr-button
        kind="primary"
        label="Créer le tag"
        disabled={!nomNouveauTag.trim()}
        onclick={creeLeTag}
      ></dsfr-button>
    </div>
  </div>
{/if}

<style lang="scss">
  .creation-tag {
    display: flex;
    flex-direction: column;
  }

  .actions-creation {
    display: flex;
    gap: 10px;
    justify-content: flex-end;
    padding: 24px 0;
  }
</style>
