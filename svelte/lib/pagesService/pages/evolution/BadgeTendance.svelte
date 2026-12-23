<script lang="ts">
  import type { Tendance } from './evolution.types';

  interface Props {
    tendance: Tendance;
  }

  let { tendance }: Props = $props();

  const APPARENCES = {
    hausse: {
      libelle: 'En hausse',
      accent: 'green-emeraude',
      icone: 'arrow-right-up-line',
    },
    baisse: {
      libelle: 'En baisse',
      accent: 'pink-macaron',
      icone: 'arrow-right-down-line',
    },
    stable: {
      libelle: 'Stable',
      accent: 'beige-gris-galet',
      icone: 'arrow-right-line',
    },
  } as const;

  const apparence = $derived(APPARENCES[tendance.sens]);
</script>

<p class="tendance">
  {apparence.libelle}
  <dsfr-badge
    label={tendance.ecart}
    type="accent"
    accent={apparence.accent}
    has-icon
    icon={apparence.icone}
    size="sm"
  ></dsfr-badge>
</p>

<style lang="scss">
  .tendance {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 6px;
    margin: 0;
    color: var(--text-default-grey);
    font-size: 0.75rem;
    line-height: 1.25rem;
  }
</style>
