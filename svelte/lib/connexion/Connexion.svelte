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
        <p class="sous-titre">
          Pour commencer à sécuriser ce service, veuillez vous créer un compte
          avec l'adresse e-mail avec laquelle vous avez été invité.
        </p>
      {:else}
        <p class="sous-titre">
          Pilotez en équipe la sécurité de vos services numériques et
          homologuez-les rapidement.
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
    flex-direction: column;
    width: 100%;
    flex-grow: 1;

    @media (min-width: 992px) {
      flex-direction: row;
    }
  }

  .contenu-texte,
  .contenu-image {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 48px 16px;

    @media (min-width: 992px) {
      flex: 1 1 0;
      min-width: 0;
      padding: 48px;
    }
  }

  .contenu-texte {
    gap: 24px;
    color: var(--texte-fonce);
    background-color: white;
    text-align: center;
  }

  .contenu-connexion {
    display: flex;
    flex-direction: column;
    gap: 24px;
    max-width: 496px;
  }

  .contenu-texte h1 {
    margin: 0;
    max-width: 500px;
    color: black;
    font-size: 2rem;
    line-height: 2.5rem;
    font-weight: bold;

    @media (min-width: 992px) {
      font-size: 2.25rem;
      line-height: 2.925rem;
    }
  }

  .sous-titre {
    margin: 0;
    font-size: 1.125rem;
    line-height: 1.75rem;
  }

  .contenu-image {
    flex-grow: 1;
    background-color: var(--cyan-clair);

    img {
      width: 100%;
      max-width: 574px;
      height: auto;
    }
  }

  dsfr-connect {
    display: block;
  }
</style>
