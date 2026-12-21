<script lang="ts">
  import { featureFlags } from '../../ui/stores/featureFlags.store';
  import { toasterStore } from '../../ui/stores/toaster.store';
  import { singulierPluriel } from '../../outils/string';
  import { servicesAvecMesuresAssociees } from '../servicesAssocies/servicesAvecMesuresAssociees.store';
  import { appliqueTagsDesServices } from '../listeMesures.api';
  import { completionDesTags } from './completionDesTags';

  let completion = $derived(completionDesTags($servicesAvecMesuresAssociees));
  let modaleOuverte = $state(false);
  let enCours = $state(false);

  const tags = (nombre: number) =>
    singulierPluriel('1 tag', `${nombre} tags`, nombre);
  const services = (nombre: number) =>
    singulierPluriel('1 service', `${nombre} services`, nombre);

  let resume = $derived(
    `${tags(completion.nombreTags)} ${singulierPluriel('sera ajouté', 'seront ajoutés', completion.nombreTags)} aux mesures concernées dans tous les services qui les ont (${services(completion.nombreServices)}).`
  );

  const appliqueATousLesServices = async () => {
    enCours = true;
    const { modifications, nombreTags, nombreServices } = completion;
    try {
      await appliqueTagsDesServices(modifications);
      await servicesAvecMesuresAssociees.rafraichis();
      modaleOuverte = false;
      toasterStore.succes(
        `Vos tags ont été appliqués à tous vos services (${tags(nombreTags)}, ${services(nombreServices)}).`,
        ''
      );
    } catch {
      toasterStore.erreur(
        'Une erreur est survenue',
        "Veuillez réessayer. Si l'erreur persiste, merci de contacter le support."
      );
    } finally {
      enCours = false;
    }
  };
</script>

{#if $featureFlags.avecTagsMesures && completion.modifications.length > 0}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <dsfr-button
    class="bouton-completion"
    label="Appliquer mes tags à tous les services"
    kind="tertiary-no-outline"
    size="md"
    has-icon
    icon="refresh-line"
    icon-place="left"
    onclick={() => (modaleOuverte = true)}
  ></dsfr-button>
{/if}

<dsfr-modal
  id="modale-completion-tags"
  has-footer
  opened={modaleOuverte}
  title="Appliquer vos tags à tous vos services ?"
  onclose={() => (modaleOuverte = false)}
>
  <p>
    {resume} Aucun tag ne sera retiré. Les services que vous créerez ensuite ne recevront
    pas ces tags automatiquement.
  </p>
  <div slot="footer" class="actions">
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <dsfr-button
      label="Annuler"
      kind="secondary"
      size="md"
      type="button"
      disabled={enCours}
      onclick={() => (modaleOuverte = false)}
    ></dsfr-button>
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <dsfr-button
      label="Appliquer à tous les services"
      kind="primary"
      size="md"
      type="button"
      disabled={enCours}
      onclick={appliqueATousLesServices}
    ></dsfr-button>
  </div>
</dsfr-modal>

<style lang="scss">
  .bouton-completion {
    white-space: nowrap;
  }

  p {
    font-size: 1rem;
    line-height: 1.5rem;
    margin: 0;
  }

  .actions {
    display: flex;
    justify-content: flex-end;
    gap: 16px;
    width: 100%;
  }
</style>
