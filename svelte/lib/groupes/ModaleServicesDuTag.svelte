<script lang="ts">
  import type { TagDetaille } from './api/tagsMesures.api';
  import type { Service } from '../tableauDeBord/tableauDeBord.d';
  import { singulierPluriel } from '../outils/string';

  interface Props {
    tag: TagDetaille | null;
    services: Service[];
    onFerme: () => void;
  }

  let { tag, services, onFerme }: Props = $props();

  let servicesDuTag = $derived.by(() => {
    if (!tag) return [];
    const idsServicesDuTag = new Set<string>(tag.idServices);
    return services
      .filter((service) => idsServicesDuTag.has(service.id))
      .sort((a, b) => a.nomService.localeCompare(b.nomService));
  });

  let servicesAssocies = $derived(
    singulierPluriel(
      '1 service associé',
      `${servicesDuTag.length} services associés`,
      servicesDuTag.length
    )
  );
</script>

<dsfr-modal
  id="modale-services-du-tag"
  size="lg"
  has-footer
  opened={tag !== null}
  title="{servicesAssocies} au tag «&nbsp;{tag?.tag}&nbsp;»"
  onclose={onFerme}
>
  <dsfr-table
    columns={[{ key: 'nom', label: 'Nom du service' }]}
    rows={servicesDuTag}
    rich
    multiline
  >
    {#each servicesDuTag as service, i (service.id)}
      <div slot="cell:nom:{i}">
        <a class="intitule-service" href="/service/{service.id}/mesures">
          <span class="nom">{service.nomService}</span>
          <span class="organisation">
            {service.organisationResponsable ?? '-'}
          </span>
        </a>
      </div>
    {/each}
  </dsfr-table>
  <div slot="footer" class="conteneur-actions-modale">
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <dsfr-button
      label="Retour à la liste des tags"
      kind="secondary"
      size="md"
      type="button"
      onclick={onFerme}
    ></dsfr-button>
  </div>
</dsfr-modal>

<style lang="scss">
  .intitule-service {
    display: flex;
    flex-direction: column;
    gap: 4px;
    color: #3a3a3a;
    text-decoration: none;
    background-image: none;

    .nom {
      font-weight: bold;
    }

    &:hover .nom {
      color: var(--bleu-mise-en-avant);
    }
  }

  .conteneur-actions-modale {
    display: flex;
    justify-content: flex-end;
    gap: 16px;
    width: 100%;
  }
</style>
