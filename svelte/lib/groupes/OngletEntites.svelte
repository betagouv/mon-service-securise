<script lang="ts">
  import { apiGroupesEntites } from './api/groupesEntites.api';
  import type { GroupeEntites } from './groupes.d';
  import OngletGroupes from './OngletGroupes.svelte';
  import { singulierPluriel } from '../outils/string';

  const lienEntitesDuGroupe = (groupe: GroupeEntites) => {
    const nombreEntites = groupe.siretsAssocies.length;
    return {
      label: `${nombreEntites} ${singulierPluriel('entité', 'entités', nombreEntites)}`,
      title: `Voir les entités du groupe ${groupe.libelle}`,
      href: `/admin/entites?idGroupe=${groupe.id}`,
    };
  };
</script>

<OngletGroupes
  identifiant="entites"
  api={apiGroupesEntites}
  textes={{
    exempleLibelle: 'exemple : Région Nord',
    aucunGroupe:
      'Saisissez un nom ci-dessus puis cliquez sur « Créer le groupe ». Vous pourrez ensuite y classer vos entités depuis la page Entités.',
    explicationListe:
      'Une entité peut appartenir à plusieurs groupes : la somme des colonnes « Entités » peut donc dépasser le nombre total d’entités de votre périmètre. Pour classer une entité dans un groupe, rendez-vous sur la page Entités.',
    colonneElements: 'Entités',
  }}
  lienElements={lienEntitesDuGroupe}
/>
