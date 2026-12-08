<script lang="ts">
  import { selectionIdsServices } from './stores/selectionService.store';
  import EtiquetteProprietaire from './elementsDeService/EtiquetteProprietaire.svelte';
  import EtiquetteContributeurs from './elementsDeService/EtiquetteContributeurs.svelte';
  import { tiroirStore } from '../ui/stores/tiroir.store';
  import TiroirGestionContributeurs from '../ui/tiroirs/TiroirGestionContributeurs.svelte';
  import { referentielNiveauxSecurite } from '../ui/referentielNiveauxSecurite';
  import EtiquetteCompletude from './elementsDeService/EtiquetteCompletude.svelte';
  import EtiquetteIndiceCyber from './elementsDeService/EtiquetteIndiceCyber.svelte';
  import IconeChargementEnCours from '../ui/IconeChargementEnCours.svelte';
  import EtiquetteHomologation from './elementsDeService/EtiquetteHomologation.svelte';
  import ActionRecommandee from './elementsDeService/ActionRecommandee.svelte';
  import type {
    BrouillonService,
    ServiceAvecIndiceCyber,
  } from './tableauDeBord.d';

  interface Props {
    indicesCyberCharges?: boolean;
    servicesAAfficher: ServiceAvecIndiceCyber[];
    brouillonsAAfficher: BrouillonService[];
    avecMentionGroupeVide?: boolean;
  }
  let {
    indicesCyberCharges = false,
    servicesAAfficher,
    brouillonsAAfficher,
    avecMentionGroupeVide = false,
  }: Props = $props();

  const NOMBRE_LIGNES_PAR_PAGE = 50;

  type Ligne =
    | { id: string; type: 'brouillon'; brouillon: BrouillonService }
    | { id: string; type: 'service'; service: ServiceAvecIndiceCyber };

  let lignes: Ligne[] = $derived([
    ...brouillonsAAfficher.map((brouillon) => ({
      id: brouillon.id,
      type: 'brouillon' as const,
      brouillon,
    })),
    ...servicesAAfficher.map((service) => ({
      id: service.id,
      type: 'service' as const,
      service,
    })),
  ]);

  let pageCourante = $derived.by(() => {
    void lignes;
    return 1;
  });

  // Passé en `|| undefined` aux attributs du web component : un `false`
  // deviendrait l'attribut "false", que dsfr-table lit comme vrai.
  let aPlusieursPages = $derived(lignes.length > NOMBRE_LIGNES_PAR_PAGE);

  let indexPremiereLigneDeLaPage = $derived(
    (pageCourante - 1) * NOMBRE_LIGNES_PAR_PAGE
  );

  let lignesDeLaPage = $derived(
    lignes.slice(
      indexPremiereLigneDeLaPage,
      indexPremiereLigneDeLaPage + NOMBRE_LIGNES_PAR_PAGE
    )
  );
</script>

{#key lignes}
  <dsfr-table
    columns={[
      { key: 'nom', label: 'Nom du service' },
      { key: 'contributeurs', label: 'Contributeurs' },
      { key: 'besoinsSecurite', label: 'Besoins de sécurité' },
      { key: 'completion', label: 'Complétion' },
      { key: 'indiceCyber', label: 'Indice cyber' },
      { key: 'homologation', label: 'Homologation' },
      { key: 'actionsRecommandees', label: 'Actions recommandées' },
    ]}
    rows={lignesDeLaPage.map((ligne) =>
      ligne.type === 'brouillon' ? ligne.brouillon : ligne.service
    )}
    total-rows={lignes.length}
    items-per-page={JSON.stringify([NOMBRE_LIGNES_PAR_PAGE])}
    has-footer={aPlusieursPages || undefined}
    has-footer-select={aPlusieursPages || undefined}
    has-footer-pagination={aPlusieursPages || undefined}
    onpagechanged={(e: CustomEvent<number>) => {
      pageCourante = e.detail;
    }}
    row-key="id"
    selectable
    rich
    select-all
    selected-row-keys={JSON.stringify($selectionIdsServices)}
    onselectionchanged={(
      e: CustomEvent<{ keys: string[]; rows: Record<string, unknown>[] }>
    ) => {
      $selectionIdsServices = e.detail.keys;
    }}
  >
    <div slot="empty">
      <p class="tableau-vide">
        {#if avecMentionGroupeVide}
          Votre groupe ne contient aucun service
        {:else}
          Aucun service ne correspond à votre recherche et aux filtres dans ce
          groupe.
        {/if}
      </p>
    </div>
    {#each lignesDeLaPage as ligne, i (ligne.id)}
      {@const index = indexPremiereLigneDeLaPage + i}
      {#if ligne.type === 'brouillon'}
        {@const brouillon = ligne.brouillon}
        <a
          slot="cell:nom:{index}"
          class="cellule-noms"
          href="/service/v2/creation?id={brouillon.id}"
        >
          <span class="denomination-service">
            <span class="indicateur-brouillon">Brouillon en cours</span>
            <span class="nom-service">{brouillon.nomService}</span>
          </span>
          <lab-anssi-icone nom="arrow-right-line" taille="sm"></lab-anssi-icone>
        </a>
        <div slot="cell:contributeurs:{index}">-</div>
        <div slot="cell:besoinsSecurite:{index}">-</div>
        <div slot="cell:completion:{index}">-</div>
        <div slot="cell:indiceCyber:{index}">-</div>
        <div slot="cell:homologation:{index}">-</div>
        <div slot="cell:actionsRecommandees:{index}">
          <dsfr-button
            label="Continuer la création"
            kind="secondary"
            markup="a"
            href="/service/v2/creation?id={brouillon.id}"
            size="sm"
            has-icon
            icon="edit-box-line"
          ></dsfr-button>
        </div>
      {:else}
        {@const service = ligne.service}
        {@const idService = service.id}
        {@const indiceCyberDuService = service.indiceCyber}
        <a
          slot="cell:nom:{index}"
          class="cellule-noms"
          href="/service/{idService}"
        >
          <span class="denomination-service">
            {#if service.estAdmin}
              <dsfr-badge
                label="Admin"
                type="accent"
                accent="blue-cumulus"
                size="sm"
              ></dsfr-badge>
            {:else if service.estSuperviseur}
              <dsfr-badge
                label="Superviseur"
                type="accent"
                accent="orange-terre-battue"
                size="sm"
              ></dsfr-badge>
            {:else if service.estProprietaire}
              <EtiquetteProprietaire />
            {/if}
            <span class="nom-service">{service.nomService}</span>
            <span class="nom-organisation">
              {service.organisationResponsable}
            </span>
          </span>
          <lab-anssi-icone nom="arrow-right-line" taille="sm"></lab-anssi-icone>
        </a>
        <div slot="cell:contributeurs:{index}">
          <EtiquetteContributeurs
            nombreContributeurs={service.nombreContributeurs}
            onclick={() =>
              tiroirStore.afficheContenu(TiroirGestionContributeurs, {
                services: [service],
              })}
          />
        </div>
        <div slot="cell:besoinsSecurite:{index}">
          {#if service.niveauSecurite}
            <dsfr-link
              label={referentielNiveauxSecurite[service.niveauSecurite]}
              href="/service/{idService}/descriptionService?etape=3"
              size="sm"
            ></dsfr-link>
          {/if}
        </div>
        <div slot="cell:completion:{index}">
          {#if service.pourcentageCompletude !== undefined}
            <EtiquetteCompletude
              pourcentageCompletude={service.pourcentageCompletude}
            />
          {/if}
        </div>
        <div slot="cell:indiceCyber:{index}">
          {#if indiceCyberDuService !== undefined}
            <EtiquetteIndiceCyber score={indiceCyberDuService} {idService} />
          {:else if !indicesCyberCharges}
            <IconeChargementEnCours />
          {/if}
        </div>
        <div slot="cell:homologation:{index}">
          {#if service.statutHomologation}
            <EtiquetteHomologation
              statutHomologation={service.statutHomologation.id}
              label={service.statutHomologation.libelle}
              dateExpiration={service.statutHomologation.dateExpiration}
              {idService}
            />
          {/if}
        </div>
        <div slot="cell:actionsRecommandees:{index}">
          {#if service.actionRecommandee}
            <ActionRecommandee action={service.actionRecommandee} {service} />
          {/if}
        </div>
      {/if}
    {/each}
  </dsfr-table>
{/key}

<style lang="scss">
  .cellule-noms {
    max-width: 280px;
    min-width: 280px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;

    &:hover {
      .nom-service {
        text-decoration: underline;
      }
    }

    .nom-service {
      color: var(--bleu-mise-en-avant);
      text-underline-offset: 2px;
    }
  }

  .denomination-service {
    overflow: hidden;
  }

  .denomination-service {
    display: flex;
    flex-direction: column;
    gap: 8px;
    font-size: 14px;
    font-weight: 700;
    line-height: 24px;
    color: var(--texte-fonce);
  }

  .indicateur-brouillon {
    font-style: italic;
    font-size: 0.75rem;
    font-weight: 400;
    line-height: 1.25rem;
    color: #3a3a3a;
    display: flex;
    flex-direction: row;
    align-items: end;
  }

  .indicateur-brouillon:before {
    content: url('/statique/assets/images/icone_brouillon.svg');
    display: flex;
    width: 12px;
    height: 12px;
    padding: 6px;
  }

  .nom-service,
  .nom-organisation {
    text-overflow: ellipsis;
    white-space: nowrap;
    overflow: hidden;
  }

  .nom-organisation {
    font-size: 12px;
    font-style: normal;
    font-weight: 400;
    line-height: 18px;
  }

  p.tableau-vide {
    color: #3a3a3a;
    font-size: 0.875rem;
    line-height: 1.5rem;
    margin: 0;
  }
</style>
