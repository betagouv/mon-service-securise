<script lang="ts">
  import { toasterStore } from '../ui/stores/toaster.store';
  import * as api from './api/tagsMesures.api';
  import { singulierPluriel } from '../outils/string';
  import type { TagDetaille } from './api/tagsMesures.api';

  interface Props {
    tag: TagDetaille | null;
    onSupprime: (tag: TagDetaille) => void;
    onFerme: () => void;
  }

  let { tag, onSupprime, onFerme }: Props = $props();

  let enCours = $state(false);
  let mesuresConcernees = $derived(
    singulierPluriel(
      "de la mesure qui l'utilise",
      `des ${tag?.nombreMesures} mesures qui l'utilisent`,
      tag?.nombreMesures ?? 0
    )
  );
  let services = $derived(
    singulierPluriel(
      '1 service',
      `${tag?.idServices.length} services`,
      tag?.idServices.length ?? 0
    )
  );

  const supprime = async () => {
    if (!tag) return;

    enCours = true;
    try {
      await api.supprimeTag(tag);
      onSupprime(tag);
      toasterStore.succes('Succès', 'Le tag a été supprimé.');
      onFerme();
    } catch {
      toasterStore.erreur(
        'Erreur',
        "Le tag n'a pas pu être supprimé, veuillez réessayer."
      );
    } finally {
      enCours = false;
    }
  };
</script>

<dsfr-modal
  id="modale-suppression-tag"
  has-footer
  opened={tag !== null}
  title="Êtes-vous sûr·e de vouloir supprimer le tag «&nbsp;{tag?.tag}&nbsp;»&nbsp;?"
  onclose={onFerme}
>
  <div>
    {#if tag}
      <p>
        Le tag sera retiré {mesuresConcernees}, dans {services}. Les mesures
        elles-mêmes ne sont pas modifiées.
      </p>
    {/if}
  </div>
  <div slot="footer" class="conteneur-actions-modale">
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <dsfr-button
      label="Annuler"
      kind="secondary"
      size="md"
      type="button"
      onclick={onFerme}
    ></dsfr-button>
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <dsfr-button
      label="Supprimer le tag"
      kind="primary"
      size="md"
      type="button"
      disabled={enCours}
      onclick={supprime}
    ></dsfr-button>
  </div>
</dsfr-modal>

<style lang="scss">
  p {
    color: #3a3a3a;
    font-size: 1rem;
    line-height: 1.5rem;
    margin: 0;
  }

  .conteneur-actions-modale {
    display: flex;
    justify-content: flex-end;
    gap: 16px;
    width: 100%;
  }
</style>
