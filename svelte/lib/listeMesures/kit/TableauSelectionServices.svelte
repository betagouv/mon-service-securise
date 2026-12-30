<script lang="ts">
  import Infobulle from '../../ui/Infobulle.svelte';
  import TagStatutMesure from '../../ui/TagStatutMesure.svelte';
  import Tableau from '../../ui/Tableau.svelte';
  import type { ServiceAssocie } from '../mesureGenerale/modification/TiroirModificationMultipleMesuresGenerales.svelte';
  import type { ReferentielStatut } from '../../ui/types';
  import type { Snippet } from 'svelte';
  import type { StatutMesure } from '../../modeles/modeleMesure';

  interface Props {
    services: ServiceAssocie[];
    statuts: ReferentielStatut;
    predicationDesactivation: (donnee: ServiceAssocie) => boolean;
    idsServicesSelectionnes: string[];
    infoStatutMesure?: Snippet<[{ statut: StatutMesure | undefined }]>;
  }

  let {
    services,
    statuts,
    predicationDesactivation,
    idsServicesSelectionnes = $bindable(),
    infoStatutMesure,
  }: Props = $props();

  let servicesOrdonnesAvecStatutAPlat = $derived(
    services
      .sort((a, b) => {
        if (
          (predicationDesactivation(a) && predicationDesactivation(b)) ||
          (!predicationDesactivation(a) && !predicationDesactivation(b))
        ) {
          return a.nomService.localeCompare(b.nomService);
        }
        return predicationDesactivation(a) ? 1 : -1;
      })
      .map((s) => ({ ...s, statut: s.mesure.statut }))
  );

  let optionsFiltrage = $derived({
    categories: [{ id: 'statut', libelle: 'Statuts' }],
    items: [
      { libelle: 'À définir', valeur: '', idCategorie: 'statut' },
      ...Object.entries(statuts).map(([id, statut]) => ({
        libelle: statut,
        valeur: id,
        idCategorie: 'statut',
      })),
    ],
  });
</script>

<Tableau
  colonnes={[
    { cle: 'nom', libelle: 'Nom du service' },
    { cle: 'statut', libelle: 'Statut actuel' },
    { cle: 'modalites', libelle: 'Précision actuelle' },
  ]}
  donnees={servicesOrdonnesAvecStatutAPlat}
  configurationRecherche={{
    champsRecherche: ['nomService', 'organisationResponsable'],
  }}
  configurationFiltrage={{ options: optionsFiltrage }}
  configurationSelection={{
    texteIndicatif: {
      vide: 'Aucun service sélectionné',
      unique: 'service sélectionné',
      multiple: 'services sélectionnés',
    },
    champSelection: 'id',
    predicatSelectionDesactive: predicationDesactivation,
  }}
  bind:selection={idsServicesSelectionnes}
>
  {#snippet cellule({ donnee, colonne })}
    {const desactive = $derived(predicationDesactivation(donnee))}
    {#if colonne.cle === 'nom'}
      <div class="contenu-nom-service">
        <div class={['intitule-service', { desactive }]}>
          <span class="nom">{donnee.nomService}</span>
          <span class="organisation">
            {donnee.organisationResponsable ?? '-'}
          </span>
        </div>
        {#if !donnee.peutEtreModifie}
          <Infobulle
            contenu="Vous ne pouvez pas sélectionner ce service car vous ne disposez pas des droits d’écriture."
          />
        {/if}
      </div>
    {:else if colonne.cle === 'statut'}
      <div class="conteneur-statut">
        <div class={{ desactive }}>
          <TagStatutMesure
            referentielStatuts={statuts}
            statut={donnee.mesure.statut}
          />
        </div>
        {@render infoStatutMesure?.({ statut: donnee.mesure.statut })}
      </div>
    {:else if colonne.cle === 'modalites'}
      {const contenu = $derived(donnee.mesure.modalites ?? '')}
      {const contenuTropLong = $derived(contenu.length > 90)}
      <div class="precision">
        <span>{contenuTropLong ? contenu.slice(0, 90) + '...' : contenu}</span>
        {#if contenuTropLong}
          <img
            src="/statique/assets/images/icone_voir_plus.svg"
            alt={contenu}
            title={contenu}
            width="16px"
            height="16px"
          />
        {/if}
      </div>
    {/if}
  {/snippet}
</Tableau>

<style lang="scss">
  span {
    color: #3a3a3a;
    font-size: 0.875rem;
    line-height: 1.5rem;
  }

  .contenu-nom-service {
    display: flex;
    flex-direction: row;
    gap: 8px;
    align-items: center;
  }

  .intitule-service {
    display: flex;
    flex-direction: column;
    gap: 4px;
    width: 318px;

    .nom {
      font-weight: bold;
    }

    .nom,
    .organisation {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }

  .conteneur-statut {
    width: 148px;
  }

  .conteneur-statut {
    display: flex;
    flex-direction: row;
    gap: 8px;
    align-items: center;
  }

  .desactive {
    opacity: 0.5;
  }

  .precision {
    display: flex;
    flex-direction: row;
    gap: 8px;
    align-items: center;
  }
</style>
