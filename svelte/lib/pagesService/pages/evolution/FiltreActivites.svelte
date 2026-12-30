<script lang="ts">
  import { tick } from 'svelte';
  import type {
    ActivitesGroupees,
    CategorieActivite,
  } from './filActivite.types';
  import { LIBELLES_CATEGORIES } from './presentationActivites';

  interface Props {
    evenements: ActivitesGroupees[];
    categorie: CategorieActivite | undefined;
    onCategorieChoisie: (categorie: CategorieActivite | undefined) => void;
  }

  let { evenements, categorie, onCategorieChoisie }: Props = $props();

  let toutEstActif = $derived(categorie === undefined);

  const categories = Object.keys(LIBELLES_CATEGORIES) as CategorieActivite[];

  const nombreDe = (categorieCherchee: CategorieActivite) =>
    evenements.filter(([activite]) => activite.categorie === categorieCherchee)
      .length;

  // Le tag du kit bascule de lui-même au clic, et ses évènements selected et
  // unselected se décalent de l'état affiché : seul le clic est fiable.
  // « Tout » est désactivé puis réactivé pour rester sélectionné.
  const choisisTout = async () => {
    onCategorieChoisie(undefined);
    toutEstActif = false;
    await tick();
    toutEstActif = true;
  };

  const bascule = (id: CategorieActivite) =>
    onCategorieChoisie(categorie === id ? undefined : id);
</script>

<ul
  class={{ 'invisible-print': categorie === undefined }}
  aria-label="Filtrer les évènements par catégorie"
>
  <li>
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <dsfr-tag
      label="Tout {evenements.length}"
      type="pressable"
      size="sm"
      pressed={toutEstActif}
      onclick={choisisTout}
    ></dsfr-tag>
  </li>
  {#each categories as id (id)}
    <li>
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <dsfr-tag
        label="{LIBELLES_CATEGORIES[id]} {nombreDe(id)}"
        type="pressable"
        size="sm"
        pressed={categorie === id}
        onclick={() => bascule(id)}
      ></dsfr-tag>
    </li>
  {/each}
</ul>

<style lang="scss">
  ul {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
</style>
