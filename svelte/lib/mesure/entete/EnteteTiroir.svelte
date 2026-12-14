<script lang="ts">
  import { configurationAffichage, store } from '../mesure.store';
  import CartouchesMesure from '../../ui/CartouchesMesure.svelte';
  import ListeTags from '../../ui/ListeTags.svelte';
  import { featureFlags } from '../../ui/stores/featureFlags.store';

  const {
    referentiel,
    indispensable,
    identifiantNumerique,
    categorie,
    thematique,
  } = $configurationAffichage;

  let tags = $derived($store.mesureEditee.mesure.tags ?? []);
</script>

<div class="entete-mesure">
  <CartouchesMesure
    {referentiel}
    {indispensable}
    {identifiantNumerique}
    {categorie}
    {thematique}
  />
  {#if $featureFlags.avecTagsMesures && tags.length > 0}
    <ListeTags {tags} />
  {/if}
</div>

<style lang="scss">
  .entete-mesure {
    margin-top: 1em;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
</style>
