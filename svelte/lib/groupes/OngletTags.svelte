<script lang="ts">
  import { apiTagsMesures } from './api/tagsMesures.api';
  import OngletGroupes from './OngletGroupes.svelte';
</script>

<OngletGroupes
  identifiant="tags"
  api={apiTagsMesures}
  textes={{
    exempleLibelle: 'exemple : RGPD',
    aucunGroupe:
      'Saisissez un nom ci-dessus puis cliquez sur « Créer le groupe ».',
    explicationListe: '',
    colonneElements: 'Mesures',
  }}
  lienElements={() => ({ label: '', title: '', href: '#' })}
/>
