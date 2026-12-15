<script lang="ts">
  import type { TagDetaille } from './api/tagsMesures.api';
  import { singulierPluriel } from '../outils/string';

  interface Props {
    tag: TagDetaille | null;
    onFerme: () => void;
  }

  let { tag, onFerme }: Props = $props();

  let nouveauNom = $derived(tag?.tag ?? '');
  let mesuresConcernees = $derived(
    singulierPluriel(
      'à la mesure qui utilise',
      `aux ${tag?.nombreMesures} mesures qui utilisent`,
      tag?.nombreMesures ?? 0
    )
  );

  const renomme = () => {
    onFerme();
  };
</script>

<dsfr-modal
  id="modale-renommage-tag"
  has-footer
  opened={tag !== null}
  title="Renommer le tag «&nbsp;{tag?.tag}&nbsp;»"
  onclose={onFerme}
>
  <p>
    Le nouveau nom s'appliquera {mesuresConcernees} ce tag, dans tous vos services.
  </p>
  <dsfr-input
    id="nom-tag-renomme"
    label="Nom du tag"
    value={nouveauNom}
    onvaluechanged={(e: CustomEvent<string>) => (nouveauNom = e.detail)}
    maxlength="50"
  ></dsfr-input>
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
      label="Enregistrer"
      kind="primary"
      size="md"
      type="button"
      disabled={!nouveauNom.trim()}
      onclick={renomme}
    ></dsfr-button>
  </div>
</dsfr-modal>

<style lang="scss">
  p {
    color: #3a3a3a;
    font-size: 1rem;
    line-height: 1.5rem;
    margin: 0 0 24px;
  }

  .conteneur-actions-modale {
    display: flex;
    justify-content: flex-end;
    gap: 16px;
    width: 100%;
  }
</style>
