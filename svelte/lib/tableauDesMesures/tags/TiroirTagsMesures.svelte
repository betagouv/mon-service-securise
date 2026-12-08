<script lang="ts">
  import ContenuTiroir from '../../ui/tiroirs/ContenuTiroir.svelte';
  import ActionsTiroir from '../../ui/tiroirs/ActionsTiroir.svelte';
  import { tiroirStore } from '../../ui/stores/tiroir.store';

  export const titre = 'Taguer 1 mesure';
  export const sousTitre =
    'Cochez les tags à appliquer, décochez ceux à retirer. Vos tags sont partagés entre tous vos services.';
</script>

<ContenuTiroir />
<ActionsTiroir>
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <dsfr-button
    label="Annuler"
    kind="tertiary-no-outline"
    onclick={() => tiroirStore.ferme()}
  ></dsfr-button>
  <dsfr-button label="Appliquer les tags" kind="primary"></dsfr-button>
</ActionsTiroir>
