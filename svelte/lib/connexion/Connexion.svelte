<script lang="ts">
  interface Props {
    urlRedirection: string;
    invite: boolean;
  }

  let { urlRedirection, invite }: Props = $props();

  let cheminRedirection = $derived(
    urlRedirection && new URL(urlRedirection).pathname
  );
</script>

<div class="conteneur">
  <div class="contenu-texte">
    {#if invite}
      <h1>Bienvenue, <br />vous avez été invité à contribuer à un service</h1>
    {:else}
      <h1>Connectez-vous ou créez votre compte</h1>
    {/if}
    <div class="contenu-connexion">
      {#if invite}
        <p class="consigne-invitation">
          Pour commencer à sécuriser ce service, veuillez vous créer un compte
          avec l'adresse e-mail avec laquelle vous avez été invité.
        </p>
      {/if}
      <dsfr-connect
        variant="pro"
        markup="a"
        href={cheminRedirection
          ? `/oidc/connexion?urlRedirection=${cheminRedirection}`
          : '/oidc/connexion'}
      ></dsfr-connect>
    </div>
  </div>

  <div class="contenu-image">
    <img
      src="/statique/assets/images/illustration_connexion.svg"
      alt="Illustration de connexion"
    />
  </div>
</div>

<style lang="scss">
  .conteneur {
    display: flex;
    width: 100%;
    flex-grow: 1;
  }

  .contenu-texte {
    flex: 1;
    padding: 30px 102px;
    color: var(--texte-fonce);
    font-size: 1rem;
    background-color: white;
    flex-direction: column;
    display: flex;
    justify-content: center;
  }

  .contenu-connexion {
    width: 496px;
    margin: 0 auto;
  }

  .contenu-texte h1 {
    color: black;
    max-width: 500px;
    align-self: center;
    font-weight: bold;
    font-size: 2.25rem;
    margin-bottom: 30px;
    margin-top: 0;
  }

  .consigne-invitation {
    margin: 0 0 30px;
    line-height: 1.5rem;
  }

  .contenu-image {
    flex: 1;
    padding: 127px 85.5px;
    background-color: var(--cyan-clair);
    flex-direction: column;
    display: flex;
    justify-content: center;
  }

  dsfr-connect {
    display: block;
    text-align: center;
  }
</style>
