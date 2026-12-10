// En `multiline`, le label masqué des cases à cocher de dsfr-table passe à la
// ligne et la case DSFR, positionnée en haut du label, n'est plus centrée
// verticalement. dsfr-table n'expose pas de `::part` : on surcharge dans son
// shadow DOM.
export const centreLesCasesACocherDuTableau = (tableau: HTMLElement) => {
  customElements.whenDefined('dsfr-table').then(() => {
    const racine = tableau.shadowRoot;
    if (!racine) return;
    const surcharge = new CSSStyleSheet();
    surcharge.replaceSync(
      '.fr-cell--fixed .fr-checkbox-group .fr-label { white-space: nowrap; }'
    );
    racine.adoptedStyleSheets = [...racine.adoptedStyleSheets, surcharge];
  });
};
