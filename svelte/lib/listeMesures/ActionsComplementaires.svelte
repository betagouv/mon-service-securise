<script lang="ts">
  import { derived } from 'svelte/store';
  import Lien from '../ui/Lien.svelte';
  import BoutonAvecListeDeroulante from '../ui/BoutonAvecListeDeroulante.svelte';
  import Infobulle from '../ui/Infobulle.svelte';
  import { storeVersionsDeService } from './mesureGenerale/modelesMesureGenerale.store';
  import { modelesMesureSpecifique } from '../ui/stores/modelesMesureSpecifique.store';
  import type { CapaciteAjoutDeMesure } from './listeMesures.d';
  import CompletionDesTags from './tags/CompletionDesTags.svelte';

  interface Props {
    capaciteAjoutDeMesure: CapaciteAjoutDeMesure;
    onajouterunemesureclick: () => void;
    onteleverserdesmesuresclick: () => void;
    afficherReferentielsExternes: boolean;
  }

  let {
    capaciteAjoutDeMesure,
    onajouterunemesureclick,
    onteleverserdesmesuresclick,
    afficherReferentielsExternes = $bindable(),
  }: Props = $props();

  let peutAjouterModelesMesureSpecifique = derived(
    modelesMesureSpecifique,
    ($s) => $s.length < capaciteAjoutDeMesure.nombreMaximum
  );
</script>

<div class="conteneur-actions">
  <dsfr-toggle
    label="Afficher les référentiels d'exigences associés"
    id="affiche-referentiels-externes"
    onvaluechanged={async (e: CustomEvent<boolean>) => {
      afficherReferentielsExternes = e.detail;
    }}
  ></dsfr-toggle>
  <div class="ligne-2">
    <CompletionDesTags />
    <Lien
      type="bouton-tertiaire"
      href="/mesures/export.csv?version={$storeVersionsDeService.versionSelectionnee}&avecReferentielsExternes={afficherReferentielsExternes}"
      titre="Télécharger la liste de mesures"
      target="_blank"
      icone="telecharger"
    />
    <div class="action-ajout-modeles-mesure-specifique">
      <BoutonAvecListeDeroulante
        titre="Ajouter une / des mesures"
        aligneADroite
        options={[
          {
            label: 'Ajouter une mesure',
            icone: 'add-line',
            action: onajouterunemesureclick,
          },
          {
            label: 'Téléverser des mesures',
            icone: 'upload-2-line',
            action: onteleverserdesmesuresclick,
          },
        ]}
        disabled={!$peutAjouterModelesMesureSpecifique}
      />
      {#if !$peutAjouterModelesMesureSpecifique}
        <Infobulle
          contenu="Vous avez atteint la limite maximale de {capaciteAjoutDeMesure.nombreMaximum} mesures. Pour ajouter des mesures, veuillez d'abord en supprimer."
        />
      {/if}
    </div>
  </div>
</div>

<style lang="scss">
  /* <Tableau> est utilisé à au moins 8 endroits… pour ne pas casser l'existant,
   on vient modifier en flex-start seulement ici, via un global.
   */
  :global(.conteneur-tableau .filtres) {
    align-items: flex-start;
    flex-wrap: wrap;
    row-gap: 24px;
  }

  .conteneur-actions {
    display: contents;

    dsfr-toggle {
      width: fit-content;
      white-space: nowrap;
      margin-left: auto;
      padding-top: 8px;
    }
  }

  .ligne-2 {
    flex-basis: 100%;
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 12px;

    .action-ajout-modeles-mesure-specifique {
      display: flex;
      align-items: center;
      gap: 4px;
      white-space: nowrap;
    }
  }
</style>
