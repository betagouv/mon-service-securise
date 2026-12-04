<script lang="ts">
  import {
    rechercheParAvancement,
    type Avancement,
  } from './stores/rechercheParAvancement.store';
  import { nombreResultats } from './stores/nombreDeResultats.store';
  import { volumetrieMesures } from './stores/volumetrieMesures.store';

  const libelles: Record<Avancement, string> = {
    statutADefinir: 'Statut à définir',
    enAction: 'En action',
    traite: 'Traité',
    toutes: 'Toutes les mesures',
  };

  const avancementsAffiches = $derived<Avancement[]>(
    $volumetrieMesures.totalSansStatut
      ? ['statutADefinir', 'enAction', 'traite', 'toutes']
      : ['enAction', 'traite', 'toutes']
  );

  const radios = $derived(
    avancementsAffiches.map((avancement) => ({
      id: `choix-statut-${avancement}`,
      label: `${libelles[avancement]} (${$nombreResultats.nombreParAvancement[avancement]})`,
      value: avancement,
    }))
  );
</script>

<dsfr-radios-group
  id="choix-du-statut"
  legend="Afficher les mesures"
  name="choixDuStatut"
  inline
  {radios}
  value={$rechercheParAvancement}
  onvaluechanged={(e: CustomEvent<Avancement>) =>
    ($rechercheParAvancement = e.detail)}
></dsfr-radios-group>
