// @vitest-environment jsdom
import { gestionnaireFocusTiroir } from '../../lib/tiroir/focusTiroir';

describe('Le gestionnaire de focus du tiroir', () => {
  let tiroir: HTMLElement;
  let boutonDOuverture: HTMLButtonElement;

  beforeEach(() => {
    document.body.innerHTML = `
      <button id="ouverture">Ouvrir</button>
      <aside id="tiroir" tabindex="-1"></aside>
    `;
    tiroir = document.getElementById('tiroir')!;
    boutonDOuverture = document.getElementById(
      'ouverture'
    ) as HTMLButtonElement;
  });

  it("donne le focus au tiroir à l'ouverture", () => {
    boutonDOuverture.focus();

    gestionnaireFocusTiroir().aLOuverture(tiroir);

    expect(document.activeElement).toBe(tiroir);
  });

  it("rend le focus à l'élément d'origine à la fermeture", () => {
    boutonDOuverture.focus();
    const gestionnaire = gestionnaireFocusTiroir();
    gestionnaire.aLOuverture(tiroir);

    gestionnaire.aLaFermeture(tiroir);

    expect(document.activeElement).toBe(boutonDOuverture);
  });

  it("ne reprend pas le focus si l'utilisateur l'a placé ailleurs dans la page", () => {
    const caseACocher = document.createElement('input');
    document.body.appendChild(caseACocher);
    boutonDOuverture.focus();
    const gestionnaire = gestionnaireFocusTiroir();
    gestionnaire.aLOuverture(tiroir);

    caseACocher.focus();
    gestionnaire.aLaFermeture(tiroir);

    expect(document.activeElement).toBe(caseACocher);
  });

  it('rend le focus si le contenu du tiroir a été retiré avec le focus dedans', () => {
    tiroir.innerHTML = '<button id="fermer">Fermer</button>';
    boutonDOuverture.focus();
    const gestionnaire = gestionnaireFocusTiroir();
    gestionnaire.aLOuverture(tiroir);

    document.getElementById('fermer')!.focus();
    tiroir.innerHTML = '';
    gestionnaire.aLaFermeture(tiroir);

    expect(document.activeElement).toBe(boutonDOuverture);
  });

  it("rend le focus au bouton interne d'un web component à la fermeture", () => {
    const hote = document.createElement('div');
    document.body.appendChild(hote);
    const boutonInterne = document.createElement('button');
    hote.attachShadow({ mode: 'open' }).appendChild(boutonInterne);
    boutonInterne.focus();
    const gestionnaire = gestionnaireFocusTiroir();
    gestionnaire.aLOuverture(tiroir);

    gestionnaire.aLaFermeture(tiroir);

    expect(hote.shadowRoot!.activeElement).toBe(boutonInterne);
  });

  it("garde l'élément d'origine si le tiroir change de contenu sans se fermer", () => {
    boutonDOuverture.focus();
    const gestionnaire = gestionnaireFocusTiroir();
    gestionnaire.aLOuverture(tiroir);

    gestionnaire.aLOuverture(tiroir);
    gestionnaire.aLaFermeture(tiroir);

    expect(document.activeElement).toBe(boutonDOuverture);
  });
});
