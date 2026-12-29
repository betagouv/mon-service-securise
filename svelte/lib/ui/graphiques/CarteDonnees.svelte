<script lang="ts">
  import type { Snippet } from 'svelte';

  export interface TableauDeDonnees {
    colonnes: Array<string>;
    lignes: Array<Array<string | number>>;
  }

  interface Props {
    id: string;
    titre: string;
    description?: string;
    infobulle?: string;
    source: string;
    date?: string;
    tableau?: TableauDeDonnees;
    reglages?: Snippet;
    children: Snippet;
    niveauTitre?: 2 | 3 | 4;
  }

  let {
    id,
    titre,
    description,
    infobulle,
    source,
    date,
    tableau,
    reglages,
    children,
    niveauTitre = 4,
  }: Props = $props();

  let vue: 'graphique' | 'tableau' = $state('graphique');

  const colonnes = $derived(
    (tableau?.colonnes ?? []).map((label, index) => ({
      key: `colonne-${index}`,
      label,
    }))
  );
  const lignes = $derived(
    (tableau?.lignes ?? []).map((ligne) =>
      Object.fromEntries(
        ligne.map((cellule, index) => [`colonne-${index}`, cellule])
      )
    )
  );
</script>

<article class="carte-donnees">
  <header>
    <svelte:element this={`h${niveauTitre}`} class="titre">
      {titre}
    </svelte:element>
    {#if infobulle}
      <dsfr-tooltip id="infobulle-{id}" content={infobulle} type="hover">
        <dsfr-button
          label="Informations complémentaires sur {titre}"
          kind="tertiary-no-outline"
          size="sm"
          preset="tooltip"
        ></dsfr-button>
      </dsfr-tooltip>
    {/if}
  </header>
  {#if description}
    <p class="description">{description}</p>
  {/if}
  {#if reglages}
    <div class="reglages">
      {@render reglages()}
    </div>
  {/if}
  <div class="contenu">
    {#if tableau && vue === 'tableau'}
      <dsfr-table
        id="tableau-{id}"
        caption={titre}
        no-caption
        columns={colonnes}
        rows={lignes}
      ></dsfr-table>
    {:else}
      {@render children()}
    {/if}
  </div>
  <footer>
    <p>{date ? `${source}, ${date}` : source}</p>
    {#if tableau}
      <div class="choix-vue" role="group" aria-label="Choisir la vue">
        <button
          type="button"
          title="Vue graphique"
          aria-label="Vue graphique"
          aria-pressed={vue === 'graphique'}
          onclick={() => (vue = 'graphique')}
        >
          <lab-anssi-icone nom="pie-chart-2-fill" taille="sm"></lab-anssi-icone>
        </button>
        <button
          type="button"
          title="Vue tableau"
          aria-label="Vue tableau"
          aria-pressed={vue === 'tableau'}
          onclick={() => (vue = 'tableau')}
        >
          <lab-anssi-icone nom="table-line" taille="sm"></lab-anssi-icone>
        </button>
      </div>
    {/if}
  </footer>
</article>

<style lang="scss">
  .carte-donnees {
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-width: 0;
    height: 100%;
    padding: 24px;
    box-sizing: border-box;
    background: var(--background-default-grey);
    box-shadow: 0 2px 3px var(--shadow-color);

    header {
      display: flex;
      align-items: flex-start;
      gap: 16px;

      .titre {
        flex: 1;
        color: var(--text-title-grey);
        font-size: 1.25rem;
        line-height: 1.75rem;
        font-weight: bold;
        margin: 0;
      }
    }

    .description {
      color: var(--text-default-grey);
      font-size: 0.75rem;
      line-height: 1.25rem;
      margin: 0;
    }

    .reglages {
      overflow-x: auto;
    }

    .contenu {
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: center;
      min-width: 0;
    }

    footer {
      display: flex;
      align-items: center;
      gap: 16px;
      min-height: 32px;

      p {
        flex: 1;
        color: var(--text-default-grey);
        font-size: 0.75rem;
        line-height: 1.25rem;
        margin: 0;
      }
    }

    .choix-vue {
      display: flex;
      border: 1px solid var(--border-default-grey);
      border-radius: 4px;

      button {
        display: flex;
        align-items: center;
        justify-content: center;
        margin: -1px;
        padding: 8px 12px;
        border: 1px solid transparent;
        border-radius: 4px;
        background: none;
        color: var(--text-title-grey);
        cursor: pointer;

        &[aria-pressed='true'] {
          border-color: var(--border-active-blue-france);
          color: var(--text-active-blue-france);
        }

        &:focus-visible {
          outline: 2px solid var(--focus-color, #0a76f6);
          outline-offset: 2px;
        }
      }
    }
  }

  @media print {
    .carte-donnees {
      break-inside: avoid;

      .choix-vue {
        display: none;
      }
    }
  }
</style>
