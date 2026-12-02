<script lang="ts">
  interface Props {
    invite: boolean;
  }

  let { invite }: Props = $props();
</script>

<div class="conteneur">
  <div class="contenu-texte">
    <div class="titre">
      {#if invite}
        <h1>Bienvenue, <br />vous avez été invité à contribuer à un service</h1>
        <p class="sous-titre">
          Pour commencer à sécuriser ce service, veuillez vous créer un compte
          avec l'adresse e-mail avec laquelle vous avez été invité.
        </p>
      {:else}
        <h1>Créez votre compte MonServiceSécurisé</h1>
      {/if}
    </div>
    <dsfr-connect variant="pro" markup="a" href="/oidc/connexion">
    </dsfr-connect>
    <p class="deja-un-compte">
      Vous avez déjà un compte ?
      <dsfr-link href="/connexion" label="Se connecter"></dsfr-link>
    </p>
  </div>

  <div class="contenu-image">
    <img
      src="/statique/assets/images/illustration_accueil_connexion.svg"
      alt=""
    />
  </div>
</div>

<style lang="scss">
  .conteneur {
    display: flex;
    flex-grow: 1;
    width: 100%;
  }

  .contenu-texte {
    flex: 0 1 800px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 40px;
    padding: 56px 102px;
    background-color: white;
    color: var(--text-title-grey);
    text-align: center;

    .titre {
      max-width: 596px;
    }

    h1 {
      margin: 0;
      font-size: 2.25rem;
      line-height: 2.925rem;
      font-weight: bold;
    }
  }

  .sous-titre {
    margin: 8px 0 0;
    font-size: 1rem;
    line-height: 1.5rem;
  }

  .deja-un-compte {
    display: flex;
    gap: 8px;
    align-items: center;
    margin: 0;
    font-size: 1rem;
    line-height: 1.5rem;
  }

  .contenu-image {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 56px 102px;
    background-color: var(--bleu-mise-en-avant);
  }
</style>
