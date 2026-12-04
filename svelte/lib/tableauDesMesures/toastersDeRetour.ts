import { toasterStore } from '../ui/stores/toaster.store';
import { enleveParametreDeUrl } from '../outils/url';

export const afficheToasterSuccesSiParametre = (
  parametre: string,
  titre: string,
  contenu: string
) => {
  const parametres = new URLSearchParams(window.location.search);
  if (parametres.get(parametre) !== 'true') return;

  toasterStore.succes(titre, contenu);
  enleveParametreDeUrl(parametre);
};
