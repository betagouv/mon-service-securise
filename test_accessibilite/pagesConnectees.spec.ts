/* eslint-disable no-restricted-syntax */
import { expect, test } from '@playwright/test';
import {
  messageDErreur,
  problemesDAccessibiliteDeLaPage,
} from '@lab-anssi/lib/accessibilite';
import {
  navigueSurPageConnectee,
  navigueSurTableauDeBordAvecConnexion,
} from './aideAuxTests.js';
import { configurationAccessibilite } from './configurationAccessibilite.js';

const pages = [
  { nom: 'Profil', url: '/profil' },
  { nom: 'Mesures', url: '/mesures' },
];

for (const { nom, url } of pages) {
  test(`La page ${nom} n'a aucune violation grave d'accessibilité`, async ({
    page,
  }) => {
    await navigueSurPageConnectee(url, page);

    const problemes = await problemesDAccessibiliteDeLaPage(
      configurationAccessibilite,
      page
    );

    expect(problemes.length, messageDErreur(problemes)).toBe(0);
  });
}

test("La page tableau de bord n'a aucune violation grave d'accessibilité", async ({
  page,
}) => {
  await navigueSurTableauDeBordAvecConnexion(page);

  const problemes = await problemesDAccessibiliteDeLaPage(
    configurationAccessibilite,
    page
  );

  expect(problemes.length, messageDErreur(problemes)).toBe(0);
});
