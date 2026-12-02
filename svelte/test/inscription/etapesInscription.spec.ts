import { describe, expect, it } from 'vitest';
import {
  etape2EstComplete,
  etape3EstComplete,
} from '../../lib/inscription/etapesInscription';

const unFormulaireEtape2Complet = () => ({
  siretEntite: '13000766900018',
  telephone: '0123456789',
  postes: ['RSSI'],
  estimationNombreServices: { borneBasse: '1', borneHaute: '10' },
});

describe("L'étape 2 de l'inscription", () => {
  it('est complète quand tous les champs obligatoires sont renseignés', () => {
    expect(etape2EstComplete(unFormulaireEtape2Complet())).toBe(true);
  });

  it("est incomplète tant qu'aucune organisation n'est choisie", () => {
    const sansOrganisation = {
      ...unFormulaireEtape2Complet(),
      siretEntite: '',
    };

    expect(etape2EstComplete(sansOrganisation)).toBe(false);
  });

  it('est incomplète tant que le téléphone ne respecte pas le format 0XXXXXXXXX', () => {
    const telephoneInvalide = {
      ...unFormulaireEtape2Complet(),
      telephone: '123',
    };

    expect(etape2EstComplete(telephoneInvalide)).toBe(false);
  });

  it("est incomplète tant qu'aucun domaine de spécialité n'est choisi", () => {
    const sansDomaine = { ...unFormulaireEtape2Complet(), postes: [] };

    expect(etape2EstComplete(sansDomaine)).toBe(false);
  });

  it("est incomplète tant que le nombre de services n'est pas estimé", () => {
    const sansEstimation = {
      ...unFormulaireEtape2Complet(),
      estimationNombreServices: null,
    };

    expect(etape2EstComplete(sansEstimation)).toBe(false);
  });
});

describe("L'étape 3 de l'inscription", () => {
  it('est complète quand les CGU sont acceptées', () => {
    expect(etape3EstComplete({ cguAcceptees: true })).toBe(true);
  });

  it('est incomplète tant que les CGU ne sont pas acceptées', () => {
    expect(etape3EstComplete({ cguAcceptees: false })).toBe(false);
  });
});
