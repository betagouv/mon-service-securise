// Le `overflow: hidden` interne de dsfr-tabs laisse le navigateur faire défiler
// les onglets horizontalement (au retour du focus après une modale, par exemple)
// et empêche le sticky. dsfr-tabs n'expose pas de `::part` : on surcharge dans
// son shadow DOM.
export const empecheLeDefilementDesOnglets = (onglets: HTMLElement) => {
  customElements.whenDefined('dsfr-tabs').then(() => {
    const racine = onglets.shadowRoot;
    if (!racine) return;
    const surcharge = new CSSStyleSheet();
    surcharge.replaceSync(':host .fr-tabs { overflow: clip; }');
    racine.adoptedStyleSheets = [...racine.adoptedStyleSheets, surcharge];
  });
};
