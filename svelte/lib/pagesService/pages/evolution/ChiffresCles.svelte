<script lang="ts">
  import type { Situation } from './evolution.types';
  import { presenteChiffresCles } from './presentationChiffresCles';

  interface Props {
    debut: Situation;
    actuelle: Situation;
  }

  let { debut, actuelle }: Props = $props();

  const chiffres = $derived(presenteChiffresCles(debut, actuelle));
</script>

<ul>
  {#each chiffres as { libelle, valeur, precision, sens } (libelle)}
    <li>
      <dsfr-card
        class={sens}
        title={valeur}
        markup="p"
        size="sm"
        no-link
        has-detail-start
        detail-start={libelle}
        {...precision
          ? { 'has-description': true, description: precision }
          : {}}
      ></dsfr-card>
    </li>
  {/each}
</ul>

<style lang="scss">
  ul {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
    gap: 16px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  dsfr-card {
    display: block;
    height: 100%;
  }

  .hausse {
    --text-default-grey: var(--text-default-success);
  }

  .baisse {
    --text-default-grey: var(--text-default-error);
  }
</style>
