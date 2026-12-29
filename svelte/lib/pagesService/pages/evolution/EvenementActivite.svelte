<script lang="ts">
  import { formateDateCourte } from '../../../ui/formatDate';
  import type { Activite, ReferentielsActivite } from './filActivite.types';
  import { presenteActivite, THEMATIQUES } from './presentationActivites';

  interface Props {
    activite: Activite;
    referentiels: ReferentielsActivite;
  }

  let { activite, referentiels }: Props = $props();

  const { titre, precision, transition } = $derived(
    presenteActivite(activite, referentiels)
  );
</script>

<li>
  <time datetime={activite.date}>{formateDateCourte(activite.date)}</time>
  <div class="contenu">
    <p class="titre">{titre}</p>
    {#if precision}
      <p>{precision}</p>
    {/if}
    {#if transition}
      <div class="transition">
        <dsfr-badge
          label={transition.avant.label}
          type="accent"
          accent={transition.avant.accent}
          size="sm"
        ></dsfr-badge>
        <span>→</span>
        <dsfr-badge
          label={transition.apres.label}
          type="accent"
          accent={transition.apres.accent}
          size="sm"
        ></dsfr-badge>
      </div>
    {/if}
    {#if activite.auteur}
      <p class="auteur">Par {activite.auteur}</p>
    {/if}
  </div>
  <dsfr-tag label={THEMATIQUES[activite.categorie]} size="sm"></dsfr-tag>
</li>

<style lang="scss">
  li {
    display: flex;
    align-items: flex-start;
    gap: 24px;
    padding: 14px 0;
    border-bottom: 1px solid var(--border-default-grey);
  }

  time {
    flex: 0 0 84px;
  }

  time,
  .auteur {
    color: var(--text-mention-grey);
    font-size: 0.75rem;
    line-height: 1.25rem;
  }

  .contenu {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
    font-size: 0.875rem;
    line-height: 1.5rem;
  }

  p {
    margin: 0;
    overflow-wrap: anywhere;
  }

  .titre {
    color: var(--text-title-grey);
    font-weight: bold;
  }

  .transition {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
</style>
