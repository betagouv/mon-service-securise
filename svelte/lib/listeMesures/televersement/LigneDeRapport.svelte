<script lang="ts">
  import {
    type ErreurModele,
    MessagesErreur,
    type ModeleTeleverse,
  } from './rapportTeleversementModelesMesureSpecifique.types.d';
  import TagEtat from '../../rapportTeleversement/composants/TagEtat.svelte';
  import CelluleDonnee from '../../rapportTeleversement/composants/CelluleDonnee.svelte';
  import TooltipErreursMultiple from '../../rapportTeleversement/composants/TooltipErreursMultiple.svelte';

  interface Props {
    ligne: ModeleTeleverse;
  }

  let { ligne }: Props = $props();

  let aUneErreur = $derived(ligne.erreurs.length > 0);
  let aDesErreurs = $derived(ligne.erreurs.length > 1);

  const contientErreur = (erreur: ErreurModele) =>
    ligne.erreurs.includes(erreur);
</script>

<tr>
  <th scope="row"><TagEtat valide={!aUneErreur} /></th>
  <th scope="row" class={['message-erreur', { aUneErreur }]}>
    <div class="cellule-erreur">
      {aUneErreur
        ? `${MessagesErreur[ligne.erreurs[0]]}${aDesErreurs ? '…' : ''}`
        : 'Aucune erreur'}
      {#if aDesErreurs}
        <TooltipErreursMultiple
          erreurs={ligne.erreurs.map((e) => MessagesErreur[e])}
        />
      {/if}
    </div>
  </th>
  <CelluleDonnee contenu={ligne.numeroLigne.toString()} />
  <CelluleDonnee
    contenu={ligne.modele.description}
    enErreur={contientErreur('INTITULE_MANQUANT') ||
      contientErreur('MESURE_DUPLIQUEE')}
    gras
  />
  <CelluleDonnee contenu={ligne.modele.descriptionLongue} />
  <CelluleDonnee enErreur={contientErreur('CATEGORIE_INCONNUE')}>
    <lab-anssi-tag
      class="tag-categorie"
      couleurFond="#f1f5f9"
      couleurTexte="#667892"
      label={ligne.modele.categorie}
    ></lab-anssi-tag>
  </CelluleDonnee>
</tr>

<style lang="scss">
  .tag-categorie {
    display: flex;
  }
</style>
