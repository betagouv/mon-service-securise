<script lang="ts">
  import type { HomologationARenouveler } from './evolution.types';
  import { presenteHomologation } from './presentationHomologation';

  interface Props {
    homologation: HomologationARenouveler;
    idService: string;
  }

  let { homologation, idService }: Props = $props();

  const { titre, validite } = $derived(presenteHomologation(homologation));
  const onglet = $derived(
    homologation.estUnRenouvellement ? 'passees' : 'actif'
  );
</script>

<dsfr-alert
  has-title
  title={titre}
  title-tag="h2"
  has-description
  type={homologation.statut === 'expiree' ? 'error' : 'warning'}
  size="md"
>
  <p slot="description">
    {validite}
    <a href="/service/{idService}/dossiers?tab={onglet}">
      Voir l'historique des homologations
    </a>
  </p>
</dsfr-alert>

<style lang="scss">
  p {
    margin: 0;
    color: var(--text-default-grey);
    line-height: 1.5rem;
  }

  a {
    text-decoration: underline;
  }
</style>
