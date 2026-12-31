<script lang="ts">
  import type {
    ActiviteMesure,
    DetailsModificationResponsable,
  } from '../../mesure.d';
  import { contributeurs } from '../../../tableauDesMesures/stores/contributeurs.store';
  import DesignationMesureActivite from './DesignationMesureActivite.svelte';

  interface Props {
    activite: ActiviteMesure;
  }

  let { activite }: Props = $props();

  const idResponsable = $derived(
    (activite.details as DetailsModificationResponsable).valeur
  );
  const intitule = $derived(
    $contributeurs.find((c) => c.id === idResponsable)?.prenomNom ??
      'Un·e utilisateur·rice'
  );
</script>

<div>
  <b>{intitule}</b>
  {activite.type === 'ajoutResponsable'
    ? 'a été désigné·e responsable de la'
    : "n'est plus responsable de la"}
  <DesignationMesureActivite {activite} />
</div>
