import lisDonneesPartagees from './modules/donneesPartagees.mjs';

$(() => {
  const { urlRedirection } = lisDonneesPartagees('url-redirection');
  const { invite } = lisDonneesPartagees('invite');

  document.body.dispatchEvent(
    new CustomEvent('svelte-recharge-connexion', {
      detail: {
        urlRedirection,
        invite,
      },
    })
  );
});
