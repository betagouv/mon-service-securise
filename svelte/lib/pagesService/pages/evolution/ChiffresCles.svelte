<script lang="ts">
  import type { Situation } from './evolution.types';
  import { presenteChiffresCles } from './presentationChiffresCles';

  interface Props {
    debut: Situation;
    actuelle: Situation;
    idService: string;
  }

  let { debut, actuelle, idService }: Props = $props();

  const chiffres = $derived(presenteChiffresCles(debut, actuelle, idService));
</script>

<ul>
  {#each chiffres as { libelle, valeur, precision, appreciation, lien } (libelle)}
    <li>
      <dsfr-card
        class={appreciation}
        title={valeur}
        markup="p"
        size="sm"
        has-detail-start
        detail-start={libelle}
        {...precision
          ? { 'has-description': true, description: precision }
          : {}}
        {...lien
          ? {
              href: lien,
              enlarge: true,
              'action-title': `${valeur} - ${libelle}, voir la liste`,
            }
          : { 'no-link': true }}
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

  @media print {
    ul {
      grid-template-columns: repeat(5, 1fr);
    }
  }

  .favorable {
    --text-default-grey: var(--text-default-success);
  }

  .defavorable {
    --text-default-grey: var(--text-default-error);
  }
</style>
