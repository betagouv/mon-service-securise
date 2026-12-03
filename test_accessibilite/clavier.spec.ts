/* eslint-disable no-restricted-syntax */
import { expect, Locator, Page, test } from '@playwright/test';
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

const ouvreAuClavier = async (page: Page, libelleDuBouton: string) => {
  const declencheur = page.getByRole('button', { name: libelleDuBouton });
  await declencheur.focus();
  await page.keyboard.press('Enter');
  const fenetre = page.getByRole('dialog');
  await expect(fenetre).toBeVisible();
  return { declencheur, fenetre };
};

test.describe('Au clavier, sur la page Risques V2', () => {
  test.beforeEach(async ({ page }) => {
    await navigueSurPageConnectee(`/service/${idServiceV2}/risques`, page);
  });

  for (const { nom, libelleDuBouton } of [
    {
      nom: 'la modale des cartographies',
      libelleDuBouton: 'Voir les 3 cartographies',
    },
    {
      nom: "le tiroir d'ajout de risque",
      libelleDuBouton: 'Ajouter un risque',
    },
  ]) {
    test(`${nom} reçoit le focus à l'ouverture`, async ({ page }) => {
      const { fenetre } = await ouvreAuClavier(page, libelleDuBouton);

      expect(await contientLeFocus(fenetre)).toBe(true);
    });

    test(`${nom} se ferme avec Échap et rend le focus au bouton qui l'a ouvert`, async ({
      page,
    }) => {
      const { declencheur, fenetre } = await ouvreAuClavier(
        page,
        libelleDuBouton
      );

      await page.keyboard.press('Escape');

      await expect(fenetre).toBeHidden();
      expect(await contientLeFocus(declencheur)).toBe(true);
    });
  }
});
