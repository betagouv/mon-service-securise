import lisDonneesPartagees from './modules/donneesPartagees.mjs';

document.addEventListener('DOMContentLoaded', () => {
  const { tokenDonneesInvite } = lisDonneesPartagees('tokenDonneesInvite');

  const doitTerminerSonInscription = tokenDonneesInvite !== undefined;
  if (doitTerminerSonInscription) {
    window.location = `/creation-compte?token=${tokenDonneesInvite}`;
    return;
  }

  const { urlRedirection } = lisDonneesPartagees('url-redirection');
  const urlParDefaut = '/tableauDeBord';

  const urlEstValide = (url) => {
    try {
      return new URL(url).origin === window.location.origin;
    } catch {
      return false;
    }
  };

  window.location =
    urlRedirection && urlEstValide(urlRedirection)
      ? urlRedirection
      : urlParDefaut;
});
