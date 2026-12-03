import { expect, Locator, test } from '@playwright/test';
import { navigueSurPageConnectee } from './aideAuxTests.js';
import { donneesTestsAccessibilite } from './donneesTestAccessibilite.js';

const { idServiceV2 } = donneesTestsAccessibilite;

// Le focus peut être dans le shadow DOM d'un web component (ex. dsfr-button) :
// on considère toute la chaîne des éléments actifs, de document jusqu'au plus profond.
const contientLeFocus = (zone: Locator) =>
  zone.evaluate((element) => {
    const chaineDesElementsActifs: Element[] = [];
    let actif = document.activeElement;
    while (actif) {
      chaineDesElementsActifs.push(actif);
      actif = actif.shadowRoot?.activeElement ?? null;
    }
    return chaineDesElementsActifs.some((e) => element.contains(e));
  });

test.describe('La modale des cartographies de risques', () => {
  test.beforeEach(async ({ page }) => {
    await navigueSurPageConnectee(`/service/${idServiceV2}/risques`, page);
  });

  test("reçoit le focus quand on l'ouvre au clavier", async ({ page }) => {
    const declencheur = page.getByRole('button', {
      name: 'Voir les 3 cartographies',
    });
    await declencheur.focus();
    await page.keyboard.press('Enter');

    const modale = page.getByRole('dialog');
    await expect(modale).toBeVisible();
    expect(await contientLeFocus(modale)).toBe(true);
  });

  test('se ferme avec Échap et rend le focus au bouton qui l’a ouverte', async ({
    page,
  }) => {
    const declencheur = page.getByRole('button', {
      name: 'Voir les 3 cartographies',
    });
    await declencheur.focus();
    await page.keyboard.press('Enter');
    const modale = page.getByRole('dialog');
    await expect(modale).toBeVisible();

    await page.keyboard.press('Escape');

    await expect(modale).toBeHidden();
    expect(await contientLeFocus(declencheur)).toBe(true);
  });
});
