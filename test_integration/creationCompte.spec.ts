import { expect, test } from '@playwright/test';
import { genereTokenPourCreationCompte } from './aideAuxTests.js';

test('La page creation-compte permet de créer un nouveau compte', async ({
  page,
}) => {
  const token = genereTokenPourCreationCompte();
  await page.goto(`/creation-compte?token=${token}`);
  await page.waitForURL(/creation-compte/);
  await page.click('text=Suivant');
  await page.click('#selection-domaine-specialite .fr-combobox__button');
  await page.click('#selection-domaine-specialite-option-RSSI');
  await page.click('body');
  await page.fill('#champ-telephone input', '0102030405');
  await page.selectOption(
    '#selection-estimation-nombre-services select',
    '1_10'
  );
  await page.click('text=Suivant');
  await page.check('dsfr-checkbox#cguAcceptees input');

  const [reponse] = await Promise.all([
    page.waitForResponse((r) => r.url().includes('/api/utilisateur')),
    page.click('text=Valider'),
  ]);

  // Après la création, l'app tente une reconnexion OIDC automatique. Le faux
  // adaptateur OIDC de test ne sait pas la mener à bien (il n'a pas d'email à
  // rejouer), donc on n'attend pas de redirection vers le tableau de bord
  expect(reponse.status()).toBe(200);
});
