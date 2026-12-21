<script lang="ts">
  import TagsDuModele from '../../tags/TagsDuModele.svelte';
  import { couvertureDesTags } from '../../tags/couvertureDesTags.store';
  import { featureFlags } from '../../../ui/stores/featureFlags.store';
  import { servicesAvecMesuresAssociees } from '../../servicesAssocies/servicesAvecMesuresAssociees.store';
  import { idsModelesModifiables } from '../../tags/idsModelesModifiables';

  interface Props {
    idModele: string;
    onAjouteDesTags?: () => void;
  }

  let { idModele, onAjouteDesTags }: Props = $props();

  let aDesTags = $derived(($couvertureDesTags[idModele]?.length ?? 0) > 0);
  let peutAjouterDesTags = $derived(
    onAjouteDesTags !== undefined &&
      idsModelesModifiables($servicesAvecMesuresAssociees).has(idModele)
  );
</script>

{#if $featureFlags.avecTagsMesures && (aDesTags || peutAjouterDesTags)}
  <div class="entete-mesure">
    <TagsDuModele {idModele} {onAjouteDesTags} />
  </div>
{/if}

<style lang="scss">
  .entete-mesure {
    margin-top: 1em;
  }
</style>
