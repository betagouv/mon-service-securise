import type { Attachment } from 'svelte/attachments';

const innerHTML = Object.getOwnPropertyDescriptor(
  Element.prototype,
  'innerHTML'
)!;

const retireLesStylesALaLecture = (element: Element) => {
  Object.defineProperty(element, 'innerHTML', {
    configurable: true,
    get: () => innerHTML.get!.call(element).replace(/ style="[^"]*"/g, ''),
    set: (html: string) => innerHTML.set!.call(element, html),
  });
};

// DSFR Chart construit ses infobulles avec `innerHTML +=` : les couleurs déjà posées sont
// relues puis réécrites en attributs `style`, que notre CSP bloque. DSFR Chart repose
// ensuite toutes les couleurs : on peut donc retirer ces attributs sans changer le rendu.
export const infobulleSansStyleEnLigne: Attachment = (conteneur) => {
  const prepareLesInfobulles = () =>
    conteneur
      .querySelectorAll('.tooltip_value')
      .forEach(retireLesStylesALaLecture);

  conteneur.addEventListener('pointerover', prepareLesInfobulles, true);
  return () =>
    conteneur.removeEventListener('pointerover', prepareLesInfobulles, true);
};
