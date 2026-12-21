<script lang="ts">
  import ListeTags from '../../ui/ListeTags.svelte';
  import { featureFlags } from '../../ui/stores/featureFlags.store';
  import { couvertureDesTags } from './couvertureDesTags.store';
  import { complementDeCouverture } from './couvertureTags';
  import { servicesAvecMesuresAssociees } from '../servicesAssocies/servicesAvecMesuresAssociees.store';
  import { idsModelesModifiables } from './idsModelesModifiables';

  interface Props {
    idModele: string;
    onAjouteDesTags?: () => void;
  }

  let { idModele, onAjouteDesTags }: Props = $props();

  let tags = $derived(
    ($couvertureDesTags[idModele] ?? []).map((couverture) => ({
      tag: couverture.tag,
      complement: complementDeCouverture(couverture),
    }))
  );

  let peutAjouterDesTags = $derived(
    onAjouteDesTags !== undefined &&
      idsModelesModifiables($servicesAvecMesuresAssociees).has(idModele)
  );

  const ajouteDesTags = (evenement: MouseEvent) => {
    evenement.preventDefault();
    onAjouteDesTags?.();
  };
</script>

{#if $featureFlags.avecTagsMesures && (tags.length > 0 || peutAjouterDesTags)}
  <ListeTags {tags}>
    {#if peutAjouterDesTags}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <dsfr-tag
        label="Ajouter des tags"
        type="clickable"
        href="#"
        size="sm"
        has-icon
        icon="add-line"
        onclick={ajouteDesTags}
      ></dsfr-tag>
    {/if}
  </ListeTags>
{/if}
