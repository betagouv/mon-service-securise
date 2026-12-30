<script lang="ts">
  import { store } from '../mesure.store';
  import SelectionPriorite from '../../ui/SelectionPriorite.svelte';
  import Avertissement from '../../ui/Avertissement.svelte';
  import SelectionStatut from '../../ui/SelectionStatut.svelte';
  import type { ReferentielPriorite, ReferentielStatut } from '../../ui/types';
  import SelectionEcheance from '../../ui/SelectionEcheance.svelte';
  import { planDActionDisponible } from '../../modeles/modeleMesure';
  import { contributeurs } from '../../tableauDesMesures/stores/contributeurs.store';
  import Initiales from '../../ui/Initiales.svelte';
  import type { IdUtilisateur } from '../mesure.d';
  import { storeAutorisations } from '../../gestionContributeurs/stores/autorisations.store';
  import { tiroirStore } from '../../ui/stores/tiroir.store';
  import TiroirGestionContributeurs from '../../ui/tiroirs/TiroirGestionContributeurs.svelte';
  import type { DonneesServicePourTiroirContributeurs } from '../../gestionContributeurs/gestionContributeurs.d';

  interface Props {
    service: DonneesServicePourTiroirContributeurs | undefined;
    visible: boolean;
    estLectureSeule: boolean;
    priorites: ReferentielPriorite;
    statuts: ReferentielStatut;
  }

  let { service, visible, estLectureSeule, priorites, statuts }: Props =
    $props();

  let planDactionNonDisponible = $derived(
    !planDActionDisponible($store.mesureEditee.mesure.statut)
  );

  let selectionDesactivee = $derived(
    estLectureSeule || planDactionNonDisponible
  );

  const afficheAvertissementStatut = !planDActionDisponible(
    $store.mesureEditee.mesure.statut
  );

  let niveauDeDroitDe = $derived(
    (idUtilisateur: IdUtilisateur) =>
      $storeAutorisations.autorisations[idUtilisateur]?.resumeNiveauDroit
  );
</script>

<div id="contenu-onglet-plan-action" class={{ visible }}>
  {#if afficheAvertissementStatut}
    <Avertissement niveau="info">
      <div class="info-accessibilite-plan-action">
        <p>
          Le plan d’action est accessible uniquement pour les mesures au statut
          <b>À lancer</b> et <b>Partielle</b>
        </p>
        <div class="pour-acceder">
          <p>Pour y accéder, modifiez le statut de cette mesure :</p>
          <SelectionStatut
            bind:statut={$store.mesureEditee.mesure.statut}
            id="statut"
            {estLectureSeule}
            referentielStatuts={statuts}
            version="accentuee"
            label="Statut"
          />
        </div>
      </div>
    </Avertissement>
  {:else}
    <p class="presentation">
      Le plan d'action vous permet de mettre en œuvre plus rapidement les
      mesures en équipe.
    </p>
  {/if}
  <SelectionPriorite
    id="priorite"
    bind:priorite={$store.mesureEditee.mesure.priorite}
    estLectureSeule={selectionDesactivee}
    avecLabel
    avecLibelleOption
    {priorites}
  />
  <SelectionEcheance
    bind:echeance={$store.mesureEditee.mesure.echeance}
    avecLabel
    estLectureSeule={selectionDesactivee}
  />
  <div>
    <p class={['label', { estLectureSeule: selectionDesactivee }]}>
      Responsable(s)
    </p>
    <p class={['sous-titre', { estLectureSeule: selectionDesactivee }]}>
      Vous pouvrez attribuer cette mesure à un ou plusieurs responsables.
    </p>
    <p class={['sous-titre', { estLectureSeule: selectionDesactivee }]}>
      <button
        disabled={selectionDesactivee || !service}
        type="button"
        onclick={() => {
          if (service)
            tiroirStore.afficheContenu(TiroirGestionContributeurs, {
              services: [service],
            });
        }}
      >
        Gérer les contributeurs
      </button>
      <span>pour modifier les droits ou ajouter des responsables.</span>
    </p>

    <div class="responsables">
      {#each $contributeurs as contributeur (contributeur.id)}
        <div class="un-responsable">
          <Initiales
            valeur={contributeur.initiales}
            resumeNiveauDroit={niveauDeDroitDe(contributeur.id)}
          />
          <div class={['nom', { estLectureSeule: selectionDesactivee }]}>
            {contributeur.prenomNom}
          </div>
          <input
            type="checkbox"
            value={contributeur.id}
            class="checkbox-contributeur"
            disabled={selectionDesactivee}
            bind:group={$store.mesureEditee.mesure.responsables}
          />
        </div>
      {/each}
    </div>
  </div>
</div>

<style>
  #contenu-onglet-plan-action:not(.visible) {
    display: none;
  }

  #contenu-onglet-plan-action {
    display: flex;
    flex-direction: column;
    gap: 24px;
  }

  p {
    margin: 0;
  }

  p.presentation {
    font-weight: bold;
    margin: 0;
  }

  .info-accessibilite-plan-action {
    display: flex;
    flex-direction: column;
    gap: 16px;

    & .pour-acceder {
      display: flex;
      flex-direction: column;
      row-gap: 4px;
      font-weight: bold;
    }
  }

  .label {
    font-weight: 500;
    line-height: 22px;
    text-align: left;
    color: var(--texte-clair);
    margin: 0 0 4px;
  }

  .sous-titre {
    color: var(--texte-clair);
    font-size: 0.8rem;
    margin-top: 2px;

    & button {
      background: none;
      border: none;
      padding: 0;
      font-weight: 500;
      line-height: 20px;
      text-decoration-line: underline;

      &:not([disabled]) {
        color: var(--bleu-mise-en-avant);
        cursor: pointer;
      }
    }
  }

  .estLectureSeule {
    color: var(--liseres-fonce);
  }

  .responsables {
    display: flex;
    flex-direction: column;
    row-gap: 18px;
    margin-top: 25px;
    width: calc(100% - 50px);
  }

  .un-responsable {
    display: flex;
    align-items: center;

    & .nom {
      font-weight: 500;
      text-overflow: ellipsis;
      overflow: hidden;
      margin-left: 8px;
      width: 15rem;
    }

    & input {
      margin: 0 0 0 auto;
      transform: none;
    }
  }
</style>
