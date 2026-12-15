<script lang="ts">
  import FermetureSurClicEnDehors from './FermetureSurClicEnDehors.svelte';

  interface Props {
    parDessusDeclencheur?: boolean;
    sousLeDeclencheur?: boolean;
    fermeMenuSiClicInterne?: boolean;
    estLectureSeule?: boolean;
    menuOuvert?: boolean;
    stopPropagation?: boolean;
    classePersonnalisee?: string;
    descriptionDeclencheur?: string;
    declencheur?: import('svelte').Snippet;
    children?: import('svelte').Snippet;
  }

  let {
    parDessusDeclencheur = false,
    sousLeDeclencheur = false,
    fermeMenuSiClicInterne = false,
    estLectureSeule = false,
    menuOuvert = $bindable(false),
    stopPropagation = false,
    classePersonnalisee = '',
    descriptionDeclencheur,
    declencheur,
    children,
  }: Props = $props();

  const popoverSupporte = 'showPopover' in HTMLElement.prototype;

  let declencheurEl: HTMLButtonElement | undefined = $state();
  let contenuEl: HTMLDivElement | undefined = $state();

  const ouvreLeMenu = (e: MouseEvent) => {
    if (stopPropagation) e.stopPropagation();
    menuOuvert = true;
  };

  export const fermeLeMenu = () => {
    menuOuvert = false;
  };

  export const focusDeclencheur = () => {
    declencheurEl?.focus();
  };

  const positionneContreLeDeclencheur = () => {
    if (!declencheurEl || !contenuEl) return;
    const { top, bottom, left, width } = declencheurEl.getBoundingClientRect();
    const hauteurMenu = contenuEl.offsetHeight;
    const depasseEnBas = top + hauteurMenu > window.innerHeight;
    const tientAuDessus = bottom - hauteurMenu >= 0;
    const hautDuMenu =
      depasseEnBas && tientAuDessus ? bottom - hauteurMenu : top;
    contenuEl.style.setProperty('--menu-haut', `${hautDuMenu}px`);
    contenuEl.style.setProperty('--declencheur-gauche', `${left}px`);
    contenuEl.style.setProperty('--declencheur-largeur', `${width}px`);
    contenuEl.style.setProperty('--declencheur-bas', `${bottom}px`);
  };

  const synchroniseAvecLePopover = (e: ToggleEvent) => {
    menuOuvert = e.newState === 'open';
  };

  const fermeSiClicInterne = () => {
    if (fermeMenuSiClicInterne) menuOuvert = false;
  };

  $effect(() => {
    if (!contenuEl) return;
    if (!popoverSupporte) {
      if (menuOuvert) positionneContreLeDeclencheur();
      return;
    }
    const popoverOuvert = contenuEl.matches(':popover-open');
    if (menuOuvert && !popoverOuvert) {
      contenuEl.showPopover();
      positionneContreLeDeclencheur();
    } else if (!menuOuvert && popoverOuvert) {
      contenuEl.hidePopover();
    }
  });

  $effect(() => {
    if (!menuOuvert) return;
    const options = { capture: true, passive: true };
    window.addEventListener('scroll', positionneContreLeDeclencheur, options);
    window.addEventListener('resize', positionneContreLeDeclencheur);
    return () => {
      window.removeEventListener(
        'scroll',
        positionneContreLeDeclencheur,
        options
      );
      window.removeEventListener('resize', positionneContreLeDeclencheur);
    };
  });
</script>

<div class="conteneur {classePersonnalisee}">
  <button
    type="button"
    class="declencheur"
    aria-expanded={menuOuvert}
    aria-describedby={descriptionDeclencheur}
    onclick={ouvreLeMenu}
    bind:this={declencheurEl}
    disabled={estLectureSeule}
  >
    {@render declencheur?.()}
  </button>
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div
    class={[
      'svelte-menu-flottant',
      {
        parDessusDeclencheur,
        sousLeDeclencheur,
        invisible: !popoverSupporte && !menuOuvert,
      },
    ]}
    popover={popoverSupporte ? 'auto' : undefined}
    bind:this={contenuEl}
    onbeforetoggle={synchroniseAvecLePopover}
    onclick={fermeSiClicInterne}
  >
    {@render children?.()}
  </div>
</div>

{#if !popoverSupporte && declencheurEl && contenuEl}
  <FermetureSurClicEnDehors
    bind:doitEtreOuvert={menuOuvert}
    elements={[declencheurEl, contenuEl]}
  />
{/if}

<style>
  .conteneur {
    display: flex;
    position: relative;
    cursor: pointer;
  }

  .svelte-menu-flottant {
    position: fixed;
    inset: auto;
    top: var(--menu-haut);
    left: calc(var(--declencheur-gauche) - 2px);
    margin: 0;
    padding: 0;
    border: none;
    background: transparent;
    overflow: visible;
    color: inherit;
    transform: translateX(-100%);
    z-index: 100;
  }

  .svelte-menu-flottant.parDessusDeclencheur {
    transform: translate(0, -1px);
  }

  .svelte-menu-flottant.sousLeDeclencheur {
    top: var(--declencheur-bas);
    left: var(--declencheur-gauche);
    transform: translateY(4px);
  }

  .invisible {
    display: none;
  }

  button {
    border: none;
    background: transparent;
    padding: 0;
    cursor: pointer;
  }

  button[disabled] {
    cursor: not-allowed;
  }
</style>
