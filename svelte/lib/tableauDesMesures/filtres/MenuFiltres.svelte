<script lang="ts">
  import MenuFlottant from '../../ui/MenuFlottant.svelte';
  import type { IdCategorie, PartieResponsable } from '../tableauDesMesures.d';
  import {
    IdReferentiel,
    rechercheParReferentiel,
  } from '../stores/rechercheParReferentiel.store';
  import { rechercheParCategorie } from '../stores/rechercheParCategorie.store';
  import type { PrioriteMesure, ReferentielPriorite } from '../../ui/types.d';
  import { rechercheParPriorite } from '../stores/rechercheParPriorite.store';
  import { rechercheEcheanceDepassee } from '../stores/rechercheParEcheance.store';
  import { rechercheMesMesures } from '../stores/rechercheMesMesures.store';
  import {
    rechercheParThematique,
    thematiques,
  } from '../stores/rechercheParThematique.store';
  import type { VersionService } from '../../../../src/modeles/versionService';
  import { rechercheParPartieResponsable } from '../stores/rechercheParPartieResponsable.store';
  import { rechercheParReferentielExterne } from '../stores/rechercheParReferentielExterne.store';
  import {
    LIBELLES_REFERENTIELS_EXTERNES,
    type ReferentielExterne,
  } from '../../referentielsExternesDeMesures/referentielsExternes';
  import { nombreDeFiltresSelectionnes } from '../stores/nombreDeFiltresSelectionnes.store';
  import { singulierPluriel } from '../../outils/string';
  import { featureFlags } from '../../ui/stores/featureFlags.store';
  import { rechercheParTags } from '../stores/rechercheParTags.store';
  import { recupereTagsUtilisateur } from '../tableauDesMesures.api';

  interface Props {
    categories: Record<IdCategorie, string>;
    priorites: ReferentielPriorite;
    versionService: VersionService;
    afficheReferentielsExterne?: boolean;
    onSupprimeFiltres?: () => void;
  }

  let {
    categories,
    priorites,
    versionService,
    afficheReferentielsExterne = false,
    onSupprimeFiltres,
  }: Props = $props();

  const partiesResponsables: { valeur: PartieResponsable; libelle: string }[] =
    [
      {
        valeur: 'Projet',
        libelle: 'Mesure(s) dont mon équipe projet est responsable',
      },
      {
        valeur: 'Presta',
        libelle: 'Mesure(s) dont mon prestataire est responsable',
      },
      {
        valeur: 'Mixte',
        libelle:
          'Mesure(s) dont mon équipe projet et mon prestataire sont responsables',
      },
    ];

  let libelleDeclencheur = $derived.by(() => {
    const { total } = $nombreDeFiltresSelectionnes;
    if (total === 0) return 'Filtres';
    return `${total} ${singulierPluriel('filtre sélectionné', 'filtres sélectionnés', total)}`;
  });

  const NOMBRE_DE_TAGS_VISIBLES_PAR_DEFAUT = 5;
  let tagsUtilisateur: string[] = $state([]);
  let menuOuvert = $state(false);
  let afficheTousLesTags = $state(false);

  const chargeTagsUtilisateur = async () => {
    if (!$featureFlags.avecTagsMesures) return;
    const tags = await recupereTagsUtilisateur();
    tagsUtilisateur = [...tags].sort();
  };

  const basculeMenu = (ouvert: boolean) => {
    menuOuvert = ouvert;
    if (ouvert) chargeTagsUtilisateur();
  };

  let tagsAffiches = $derived(
    afficheTousLesTags
      ? tagsUtilisateur
      : tagsUtilisateur.slice(0, NOMBRE_DE_TAGS_VISIBLES_PAR_DEFAUT)
  );
  let resteDesTagsMasques = $derived(
    tagsUtilisateur.length > tagsAffiches.length
  );

  const avecNombre = (libelle: string, nombre: number) =>
    nombre > 0 ? `${libelle} (${nombre})` : libelle;

  const bascule = <T,>(selection: T[], valeur: T, coche: boolean) =>
    coche ? [...selection, valeur] : selection.filter((v) => v !== valeur);

  let anssiIndispensable = $derived(
    $rechercheParReferentiel.includes(IdReferentiel.ANSSIIndispensable)
  );
  let anssiRecommandee = $derived(
    $rechercheParReferentiel.includes(IdReferentiel.ANSSIRecommandee)
  );

  const basculeANSSI = (coche: boolean) => {
    if (coche) rechercheParReferentiel.ajouteLesReferentielsANSSI();
    else rechercheParReferentiel.supprimeLesReferentielsANSSI();
  };

  const basculeReferentiel = (referentiel: IdReferentiel, coche: boolean) =>
    ($rechercheParReferentiel = bascule(
      $rechercheParReferentiel,
      referentiel,
      coche
    ));
</script>

<MenuFlottant
  sousLeDeclencheur
  classePersonnalisee="menu-filtres"
  bind:menuOuvert={() => menuOuvert, basculeMenu}
>
  {#snippet declencheur()}
    <span class="faux-select">
      <span class="libelle">{libelleDeclencheur}</span>
      <lab-anssi-icone nom="arrow-down-s-line" taille="sm"></lab-anssi-icone>
    </span>
  {/snippet}

  <div class="panneau-filtres">
    <div class="haut">
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <dsfr-button
        label="Effacer les filtres"
        kind="tertiary"
        size="md"
        type="button"
        has-icon
        icon="check-line"
        icon-place="left"
        centered
        onclick={onSupprimeFiltres}
      ></dsfr-button>
    </div>

    {#if $featureFlags.avecTagsMesures && tagsUtilisateur.length > 0}
      <dsfr-accordion
        label={avecNombre('Mes tags', $nombreDeFiltresSelectionnes.tags)}
      >
        <div class="cases">
          {#each tagsAffiches as tag, index (tag)}
            <dsfr-checkbox
              id="filtre-tag-{index}"
              name="filtre-tag-{index}"
              label={tag}
              size="md"
              checked={$rechercheParTags.includes(tag)}
              onvaluechanged={(e: CustomEvent<boolean>) =>
                ($rechercheParTags = bascule($rechercheParTags, tag, e.detail))}
            ></dsfr-checkbox>
          {/each}
          {#if resteDesTagsMasques}
            <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
            <dsfr-button
              label="Voir tous les tags ({tagsUtilisateur.length})"
              kind="tertiary-no-outline"
              size="md"
              type="button"
              onclick={() => (afficheTousLesTags = true)}
            ></dsfr-button>
          {/if}
        </div>
      </dsfr-accordion>
    {/if}

    <dsfr-accordion
      label={avecNombre(
        'Catégories de cybersécurité',
        $nombreDeFiltresSelectionnes.categories
      )}
    >
      <div class="cases">
        {#each Object.entries(categories) as [id, categorie] (id)}
          <dsfr-checkbox
            id="filtre-categorie-{id}"
            name="filtre-categorie-{id}"
            label={categorie}
            size="md"
            checked={$rechercheParCategorie.includes(id as IdCategorie)}
            onvaluechanged={(e: CustomEvent<boolean>) =>
              ($rechercheParCategorie = bascule(
                $rechercheParCategorie,
                id as IdCategorie,
                e.detail
              ))}
          ></dsfr-checkbox>
        {/each}
      </div>
    </dsfr-accordion>

    {#if versionService === 'v2'}
      <dsfr-accordion
        label={avecNombre(
          'Thématiques',
          $nombreDeFiltresSelectionnes.thematiques
        )}
      >
        <div class="cases">
          {#each thematiques as thematique, index (thematique)}
            <dsfr-checkbox
              id="filtre-thematique-{index}"
              name="filtre-thematique-{index}"
              label={thematique}
              size="md"
              checked={$rechercheParThematique.includes(thematique)}
              onvaluechanged={(e: CustomEvent<boolean>) =>
                ($rechercheParThematique = bascule(
                  $rechercheParThematique,
                  thematique,
                  e.detail
                ))}
            ></dsfr-checkbox>
          {/each}
        </div>
      </dsfr-accordion>
    {/if}

    <dsfr-accordion
      label={avecNombre(
        'Mesures par référentiel',
        $nombreDeFiltresSelectionnes.referentiels
      )}
    >
      <div class="cases">
        <dsfr-checkbox
          id="filtre-anssi"
          name="filtre-anssi"
          label="ANSSI"
          size="md"
          checked={anssiIndispensable && anssiRecommandee}
          indeterminate={anssiIndispensable !== anssiRecommandee}
          onvaluechanged={(e: CustomEvent<boolean>) => basculeANSSI(e.detail)}
        ></dsfr-checkbox>
        <div class="cases decalees">
          <dsfr-checkbox
            id="filtre-anssi-indispensable"
            name="filtre-anssi-indispensable"
            label="Indispensable"
            size="md"
            checked={anssiIndispensable}
            onvaluechanged={(e: CustomEvent<boolean>) =>
              basculeReferentiel(IdReferentiel.ANSSIIndispensable, e.detail)}
          ></dsfr-checkbox>
          <dsfr-checkbox
            id="filtre-anssi-recommandee"
            name="filtre-anssi-recommandee"
            label="Recommandée"
            size="md"
            checked={anssiRecommandee}
            onvaluechanged={(e: CustomEvent<boolean>) =>
              basculeReferentiel(IdReferentiel.ANSSIRecommandee, e.detail)}
          ></dsfr-checkbox>
        </div>
        <dsfr-checkbox
          id="filtre-mesure-cnil"
          name="filtre-mesure-cnil"
          label="CNIL"
          size="md"
          checked={$rechercheParReferentiel.includes(IdReferentiel.CNIL)}
          onvaluechanged={(e: CustomEvent<boolean>) =>
            basculeReferentiel(IdReferentiel.CNIL, e.detail)}
        ></dsfr-checkbox>
        <dsfr-checkbox
          id="filtre-mesure-ajoutee"
          name="filtre-mesure-ajoutee"
          label="Mesures ajoutées"
          size="md"
          checked={$rechercheParReferentiel.includes(
            IdReferentiel.MesureAjoutee
          )}
          onvaluechanged={(e: CustomEvent<boolean>) =>
            basculeReferentiel(IdReferentiel.MesureAjoutee, e.detail)}
        ></dsfr-checkbox>
      </div>
    </dsfr-accordion>

    {#if afficheReferentielsExterne}
      <dsfr-accordion
        label={avecNombre(
          "Référentiels d'exigences associés",
          $nombreDeFiltresSelectionnes.referentielsExternes
        )}
      >
        <div class="cases">
          {#each Object.entries(LIBELLES_REFERENTIELS_EXTERNES) as [id, libelle] (id)}
            <dsfr-checkbox
              id="filtre-referentiel-externe-{id}"
              name="filtre-referentiel-externe-{id}"
              label={libelle}
              size="md"
              checked={$rechercheParReferentielExterne.includes(
                id as ReferentielExterne
              )}
              onvaluechanged={(e: CustomEvent<boolean>) =>
                ($rechercheParReferentielExterne = bascule(
                  $rechercheParReferentielExterne,
                  id as ReferentielExterne,
                  e.detail
                ))}
            ></dsfr-checkbox>
          {/each}
        </div>
      </dsfr-accordion>
    {/if}

    <dsfr-accordion
      label={avecNombre('Priorité', $nombreDeFiltresSelectionnes.priorites)}
    >
      <div class="cases">
        {#each Object.entries(priorites) as [id, labels] (id)}
          <dsfr-checkbox
            id="filtre-priorite-{id}"
            name="filtre-priorite-{id}"
            label={labels.libelleComplet}
            size="md"
            checked={$rechercheParPriorite.includes(id as PrioriteMesure)}
            onvaluechanged={(e: CustomEvent<boolean>) =>
              ($rechercheParPriorite = bascule(
                $rechercheParPriorite,
                id as PrioriteMesure,
                e.detail
              ))}
          ></dsfr-checkbox>
        {/each}
      </div>
    </dsfr-accordion>

    <dsfr-accordion
      label={avecNombre('Échéance', $nombreDeFiltresSelectionnes.echeance)}
    >
      <div class="cases">
        <dsfr-checkbox
          id="filtre-echeance-depassee"
          name="filtre-echeance-depassee"
          label="Échéance dépassée"
          size="md"
          checked={$rechercheEcheanceDepassee}
          onvaluechanged={(e: CustomEvent<boolean>) =>
            ($rechercheEcheanceDepassee = e.detail)}
        ></dsfr-checkbox>
      </div>
    </dsfr-accordion>

    <dsfr-accordion
      label={avecNombre(
        'Attribution des mesures',
        $nombreDeFiltresSelectionnes.attribution
      )}
    >
      <div class="cases">
        <dsfr-checkbox
          id="filtre-mes-mesures"
          name="filtre-mes-mesures"
          label="Mesure(s) dont je suis responsable"
          size="md"
          checked={$rechercheMesMesures}
          onvaluechanged={(e: CustomEvent<boolean>) =>
            ($rechercheMesMesures = e.detail)}
        ></dsfr-checkbox>
        {#if versionService === 'v2'}
          {#each partiesResponsables as { valeur, libelle } (valeur)}
            <dsfr-checkbox
              id="filtre-partie-responsable-{valeur}"
              name="filtre-partie-responsable-{valeur}"
              label={libelle}
              size="md"
              checked={$rechercheParPartieResponsable.includes(valeur)}
              onvaluechanged={(e: CustomEvent<boolean>) =>
                ($rechercheParPartieResponsable = bascule(
                  $rechercheParPartieResponsable,
                  valeur,
                  e.detail
                ))}
            ></dsfr-checkbox>
          {/each}
        {/if}
      </div>
    </dsfr-accordion>
  </div>
</MenuFlottant>

<style lang="scss">
  .faux-select {
    display: flex;
    align-items: center;
    gap: 6px;
    width: 280px;
    padding: 8px 16px;
    border-bottom: 2px solid var(--border-plain-grey, #3a3a3a);
    border-radius: 4px 4px 0 0;
    background: var(--background-contrast-grey, #eee);
    color: var(--text-default-grey, #3a3a3a);
    font-size: 1rem;
    line-height: 1.5rem;
    text-align: left;

    .libelle {
      flex: 1;
    }
  }

  .panneau-filtres {
    display: flex;
    flex-direction: column;
    width: 360px;
    max-height: calc(100vh - 320px);
    overflow-x: hidden;
    overflow-y: auto;
    padding: 8px 0;
    border: 1px solid var(--border-default-grey, #ddd);
    background: white;
    box-shadow: 0 6px 18px 0 rgba(0, 0, 0, 0.16);
    text-align: left;
  }

  .haut {
    display: flex;
    flex-direction: column;
    padding: 8px 16px;
  }

  .cases {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .decalees {
    margin-left: 24px;
  }
</style>
