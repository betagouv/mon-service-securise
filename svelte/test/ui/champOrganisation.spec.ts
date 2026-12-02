import { describe, expect, it } from 'vitest';
import { statutChampOrganisation } from '../../lib/ui/champOrganisation';

describe('Le statut du champ organisation', () => {
  it("est normal tant que l'utilisateur n'a pas quitté le champ", () => {
    expect(
      statutChampOrganisation({
        desactive: false,
        siret: undefined,
        champQuitte: false,
      })
    ).toBe('default');
  });

  it("est en erreur quand l'utilisateur quitte le champ sans choisir d'organisation", () => {
    expect(
      statutChampOrganisation({
        desactive: false,
        siret: undefined,
        champQuitte: true,
      })
    ).toBe('error');
  });

  it('est normal une fois une organisation choisie', () => {
    expect(
      statutChampOrganisation({
        desactive: false,
        siret: '13000766900018',
        champQuitte: true,
      })
    ).toBe('default');
  });

  it("n'est jamais en erreur quand le champ est désactivé", () => {
    expect(
      statutChampOrganisation({
        desactive: true,
        siret: undefined,
        champQuitte: true,
      })
    ).toBe('default');
  });
});
