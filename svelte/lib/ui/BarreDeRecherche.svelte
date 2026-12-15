<script lang="ts">
  interface Props {
    recherche: string;
    placeholder?: string;
  }

  let { recherche = $bindable(), placeholder = 'Rechercher' }: Props = $props();

  const metsAJourRecherche = (e: CustomEvent<string>) => (recherche = e.detail);
</script>

<dsfr-search
  {placeholder}
  onvaluechanged={metsAJourRecherche}
  input-id="recherche"
  input-label="Rechercher"
  button-label="Rechercher"
  value={recherche}
></dsfr-search>

<style>
  dsfr-search {
    min-width: 328px;
  }
</style>
