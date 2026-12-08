<script lang="ts">
  import ContenuTiroir from '../../ui/tiroirs/ContenuTiroir.svelte';
  import ActionsTiroir from '../../ui/tiroirs/ActionsTiroir.svelte';
  import { tiroirStore } from '../../ui/stores/tiroir.store';
  import { toasterStore } from '../../ui/stores/toaster.store';
  import { appliqueTagsMesures } from '../tableauDesMesures.api';
  import type { IdService } from '../tableauDesMesures.d';

  export const titre = 'Taguer 1 mesure';
  export const sousTitre =
    'Cochez les tags à appliquer, décochez ceux à retirer. Vos tags sont partagés entre tous vos services.';

  interface Props {
    idService: IdService;
    idMesure: string;
  }

  let { idService, idMesure }: Props = $props();

  const tags = ['API', 'Pentest'];

  const appliqueLesTags = async () => {
    await appliqueTagsMesures(idService, [{ idMesure, tags }]);
    tiroirStore.ferme();
    toasterStore.succes(
      'Les modifications des tags ont bien été prises en compte.',
      ''
    );
    document.body.dispatchEvent(new CustomEvent('mesure-modifiee'));
  };
</script>

<ContenuTiroir />
<ActionsTiroir>
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <dsfr-button
    label="Annuler"
    kind="tertiary-no-outline"
    onclick={() => tiroirStore.ferme()}
  ></dsfr-button>
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <dsfr-button
    label="Appliquer les tags"
    kind="primary"
    onclick={appliqueLesTags}
  ></dsfr-button>
</ActionsTiroir>
