import { describe, expect, it } from 'vitest';
import {
  champsEnErreurEtape2,
  champsEnErreurEtape3,
  messageRecapitulatifErreurs,
} from '../../lib/inscription/etapesInscription';

const unFormulaireEtape2Complet = () => ({
  siretEntite: '13000766900018',
  telephone: '0123456789',
  postes: ['RSSI'],
  estimationNombreServices: { borneBasse: '1', borneHaute: '10' },
});

describe("Les champs en erreur de l'étape 2 de l'inscription", () => {
  it('sont absents quand tous les champs obligatoires sont renseignés', () => {
    expect(champsEnErreurEtape2(unFormulaireEtape2Complet())).toEqual([]);
  });

  it("signalent l'organisation tant qu'aucune n'est choisie", () => {
    const sansOrganisation = {
      ...unFormulaireEtape2Complet(),
      siretEntite: '',
    };

    expect(champsEnErreurEtape2(sansOrganisation)).toEqual(['organisation']);
  });

  it("signalent le téléphone tant qu'il ne respecte pas le format 0XXXXXXXXX", () => {
    const telephoneInvalide = {
      ...unFormulaireEtape2Complet(),
      telephone: '123',
    };

    expect(champsEnErreurEtape2(telephoneInvalide)).toEqual(['telephone']);
  });

  it("signalent le domaine de spécialité tant qu'aucun n'est choisi", () => {
    const sansDomaine = { ...unFormulaireEtape2Complet(), postes: [] };

    expect(champsEnErreurEtape2(sansDomaine)).toEqual(['domaineSpecialite']);
  });

  it("signalent le nombre de services tant qu'il n'est pas estimé", () => {
    const sansEstimation = {
      ...unFormulaireEtape2Complet(),
      estimationNombreServices: null,
    };

    expect(champsEnErreurEtape2(sansEstimation)).toEqual(['nombreServices']);
  });

  it("sont listés dans l'ordre d'affichage du formulaire", () => {
    const formulaireVide = {
      siretEntite: '',
      telephone: '',
      postes: [],
      estimationNombreServices: null,
    };

    expect(champsEnErreurEtape2(formulaireVide)).toEqual([
      'organisation',
      'telephone',
      'domaineSpecialite',
      'nombreServices',
    ]);
  });
});

describe("Les champs en erreur de l'étape 3 de l'inscription", () => {
  it("signalent les CGU tant qu'elles ne sont pas acceptées", () => {
    expect(champsEnErreurEtape3({ cguAcceptees: false })).toEqual(['cgu']);
  });

  it('sont absents une fois les CGU acceptées', () => {
    expect(champsEnErreurEtape3({ cguAcceptees: true })).toEqual([]);
  });
});

describe('Le message récapitulatif des erreurs', () => {
  it("est vide quand aucun champ n'est en erreur", () => {
    expect(messageRecapitulatifErreurs([])).toBe('');
  });

  it('nomme le champ en erreur quand il est seul', () => {
    expect(messageRecapitulatifErreurs(['telephone'])).toBe(
      'Le formulaire contient 1 erreur : Téléphone.'
    );
  });

  it('compte et nomme les champs en erreur quand il y en a plusieurs', () => {
    expect(
      messageRecapitulatifErreurs(['telephone', 'domaineSpecialite'])
    ).toBe(
      'Le formulaire contient 2 erreurs : Téléphone, Domaine de spécialité.'
    );
  });
});
