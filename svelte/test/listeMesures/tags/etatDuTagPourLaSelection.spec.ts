import { describe, expect, it } from 'vitest';
import type {
  PersonnalisationMesure,
  ServiceAvecMesuresAssociees,
} from '../../../lib/listeMesures/listeMesures.d';
import type { MesureSpecifique } from '../../../lib/ui/types.d';
import {
  etatDuTagPourLaSelection,
  legendeDuTagPourLaSelection,
} from '../../../lib/listeMesures/tags/etatDuTagPourLaSelection';

const unService = (
  id: string,
  {
    mesuresAssociees = {},
    mesuresSpecifiques = [],
    peutEtreModifie = true,
  }: {
    mesuresAssociees?: Record<string, PersonnalisationMesure>;
    mesuresSpecifiques?: Partial<MesureSpecifique>[];
    peutEtreModifie?: boolean;
  } = {}
): ServiceAvecMesuresAssociees => ({
  id,
  nomService: `Service ${id}`,
  organisationResponsable: 'Une organisation',
  mesuresAssociees,
  mesuresSpecifiques: mesuresSpecifiques as MesureSpecifique[],
  peutEtreModifie,
  niveauSecurite: 'niveau1',
  typeService: ['api'],
});

describe("L'état d'un tag pour les mesures sélectionnées", () => {
  it('est coché quand toutes les mesures sélectionnées ont le tag sur tous leurs services', () => {
    const services = [
      unService('S1', {
        mesuresAssociees: { M1: { tags: ['API'] }, M2: { tags: ['API'] } },
      }),
      unService('S2', { mesuresAssociees: { M1: { tags: ['API'] } } }),
    ];

    const etat = etatDuTagPourLaSelection(services, ['M1', 'M2'], 'API');

    expect(etat).toBe('coche');
  });

  it("est indéterminé quand une mesure n'a le tag que sur une partie de ses services", () => {
    const services = [
      unService('S1', { mesuresAssociees: { M1: { tags: ['API'] } } }),
      unService('S2', { mesuresAssociees: { M1: { tags: [] } } }),
    ];

    const etat = etatDuTagPourLaSelection(services, ['M1'], 'API');

    expect(etat).toBe('indetermine');
  });

  it('est indéterminé quand seule une partie des mesures sélectionnées a le tag', () => {
    const services = [
      unService('S1', {
        mesuresAssociees: { M1: { tags: ['API'] }, M2: { tags: [] } },
      }),
    ];

    const etat = etatDuTagPourLaSelection(services, ['M1', 'M2'], 'API');

    expect(etat).toBe('indetermine');
  });

  it("est décoché quand aucune mesure sélectionnée n'a le tag", () => {
    const services = [
      unService('S1', {
        mesuresAssociees: { M1: { tags: ['Pentest'] }, M2: { tags: ['API'] } },
      }),
    ];

    const etat = etatDuTagPourLaSelection(services, ['M1'], 'API');

    expect(etat).toBe('decoche');
  });

  it('ne tient pas compte des services non modifiables', () => {
    const services = [
      unService('S1', { mesuresAssociees: { M1: { tags: ['API'] } } }),
      unService('S2', {
        mesuresAssociees: { M1: { tags: [] }, M2: { tags: ['API'] } },
        peutEtreModifie: false,
      }),
    ];

    expect(etatDuTagPourLaSelection(services, ['M1'], 'API')).toBe('coche');
    expect(etatDuTagPourLaSelection(services, ['M2'], 'API')).toBe('decoche');
  });

  it("ignore les mesures sélectionnées qui n'ont aucun service modifiable", () => {
    const services = [
      unService('S1', { mesuresAssociees: { M1: { tags: ['API'] } } }),
    ];

    const etat = etatDuTagPourLaSelection(services, ['M1', 'M2'], 'API');

    expect(etat).toBe('coche');
  });

  it("est décoché quand aucune mesure sélectionnée n'a de service modifiable", () => {
    const services = [
      unService('S1', {
        mesuresAssociees: { M1: { tags: ['API'] } },
        peutEtreModifie: false,
      }),
    ];

    const etat = etatDuTagPourLaSelection(services, ['M1'], 'API');

    expect(etat).toBe('decoche');
  });

  it('identifie les mesures spécifiques par leur modèle', () => {
    const services = [
      unService('S1', {
        mesuresSpecifiques: [{ id: 'MS1', idModele: 'MOD1', tags: ['API'] }],
      }),
      unService('S2', {
        mesuresSpecifiques: [{ id: 'MS2', idModele: 'MOD1', tags: ['API'] }],
      }),
    ];

    const etat = etatDuTagPourLaSelection(services, ['MOD1'], 'API');

    expect(etat).toBe('coche');
  });
});

describe("La légende d'un tag partiellement présent sur les mesures sélectionnées", () => {
  it("n'existe pas quand le tag est sur toutes les mesures, dans tous leurs services", () => {
    const services = [
      unService('S1', { mesuresAssociees: { M1: { tags: ['API'] } } }),
    ];

    expect(legendeDuTagPourLaSelection(services, ['M1'], 'API')).toBe(
      undefined
    );
  });

  it('indique sur combien de mesures il est quand il manque sur des mesures', () => {
    const services = [
      unService('S1', {
        mesuresAssociees: {
          M1: { tags: ['API'] },
          M2: { tags: [] },
          M3: { tags: [] },
        },
      }),
    ];

    expect(
      legendeDuTagPourLaSelection(services, ['M1', 'M2', 'M3'], 'API')
    ).toBe('Sur 1 des 3 mesures');
  });

  it('indique dans combien de services il manque encore quand il manque dans des services', () => {
    const services = [
      unService('S1', { mesuresAssociees: { M1: { tags: ['API'] } } }),
      unService('S2', { mesuresAssociees: { M1: { tags: [] } } }),
      unService('S3', { mesuresAssociees: { M1: { tags: [] } } }),
    ];

    expect(legendeDuTagPourLaSelection(services, ['M1'], 'API')).toBe(
      'Pas encore dans 2 de vos 3 services'
    );
  });

  it('compte une seule fois un service où il manque sur plusieurs mesures', () => {
    const services = [
      unService('S1', {
        mesuresAssociees: { M1: { tags: ['API'] }, M2: { tags: ['API'] } },
      }),
      unService('S2', {
        mesuresAssociees: { M1: { tags: [] }, M2: { tags: [] } },
      }),
    ];

    expect(legendeDuTagPourLaSelection(services, ['M1', 'M2'], 'API')).toBe(
      'Pas encore dans 1 de vos 2 services'
    );
  });

  it('combine les deux raisons sans croiser les chiffres', () => {
    const services = [
      unService('S1', {
        mesuresAssociees: { M1: { tags: ['API'] }, M2: { tags: [] } },
      }),
      unService('S2', { mesuresAssociees: { M1: { tags: [] } } }),
    ];

    expect(legendeDuTagPourLaSelection(services, ['M1', 'M2'], 'API')).toBe(
      'Sur 1 des 2 mesures · pas dans tous vos services'
    );
  });
});
