<script lang="ts">
  import { toasterStore } from '../ui/stores/toaster.store';
  import * as api from './api/tagsMesures.api';
  import type { TagDetaille } from './api/tagsMesures.api';
  import { singulierPluriel } from '../outils/string';

  interface Props {
    tag: TagDetaille | null;
    onRenomme: () => void;
    onFerme: () => void;
  }

  let { tag, onRenomme, onFerme }: Props = $props();

  let enCours = $state(false);

  let nouveauNom = $derived(tag?.tag ?? '');
  let mesuresConcernees = $derived(
    singulierPluriel(
      'à la mesure qui utilise',
      `aux ${tag?.nombreMesures} mesures qui utilisent`,
      tag?.nombreMesures ?? 0
    )
  );

  const renomme = async () => {
    if (!tag || !nouveauNom.trim()) return;

    enCours = true;
    try {
      await api.renommeTag(tag, nouveauNom);
      onRenomme();
      toasterStore.succes('Succès', 'Le tag a été renommé.');
      onFerme();
    } catch {
      toasterStore.erreur(
        'Erreur',
        "Le tag n'a pas pu être renommé, veuillez réessayer."
      );
    } finally {
      enCours = false;
    }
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
      disabled={enCours || !nouveauNom.trim()}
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
