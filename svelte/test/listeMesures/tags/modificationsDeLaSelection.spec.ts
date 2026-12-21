import { describe, expect, it } from 'vitest';
import type {
  PersonnalisationMesure,
  ServiceAvecMesuresAssociees,
} from '../../../lib/listeMesures/listeMesures.d';
import type { MesureSpecifique } from '../../../lib/ui/types.d';
import { modificationsDeLaSelection } from '../../../lib/listeMesures/tags/modificationsDeLaSelection';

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

describe('Les modifications de tags à envoyer pour les mesures sélectionnées', () => {
  it('ajoutent le tag sur chaque mesure sélectionnée, service par service', () => {
    const services = [
      unService('S1', { mesuresAssociees: { M1: {}, M2: {} } }),
      unService('S2', { mesuresAssociees: { M1: {} } }),
    ];

    const modifications = modificationsDeLaSelection(services, ['M1'], {
      ajoutes: ['API'],
      retires: [],
    });

    expect(modifications).toEqual([
      {
        idService: 'S1',
        mesures: [{ idMesure: 'M1', ajoutes: ['API'], retires: [] }],
      },
      {
        idService: 'S2',
        mesures: [{ idMesure: 'M1', ajoutes: ['API'], retires: [] }],
      },
    ]);
  });

  it("n'envoient que ce qui change sur chaque mesure", () => {
    const services = [
      unService('S1', {
        mesuresAssociees: {
          M1: { tags: ['API', 'Obsolète'] },
          M2: { tags: ['API'] },
        },
      }),
    ];

    const modifications = modificationsDeLaSelection(services, ['M1', 'M2'], {
      ajoutes: ['API'],
      retires: ['Obsolète'],
    });

    expect(modifications).toEqual([
      {
        idService: 'S1',
        mesures: [{ idMesure: 'M1', ajoutes: [], retires: ['Obsolète'] }],
      },
    ]);
  });

  it('ignorent les services non modifiables', () => {
    const services = [
      unService('S1', {
        mesuresAssociees: { M1: {} },
        peutEtreModifie: false,
      }),
    ];

    const modifications = modificationsDeLaSelection(services, ['M1'], {
      ajoutes: ['API'],
      retires: [],
    });

    expect(modifications).toEqual([]);
  });

  it("utilisent l'identifiant de la mesure spécifique dans chaque service", () => {
    const services = [
      unService('S1', {
        mesuresSpecifiques: [{ id: 'MS1', idModele: 'MOD1', tags: [] }],
      }),
    ];

    const modifications = modificationsDeLaSelection(services, ['MOD1'], {
      ajoutes: ['API'],
      retires: [],
    });

    expect(modifications).toEqual([
      {
        idService: 'S1',
        mesures: [{ idMesure: 'MS1', ajoutes: ['API'], retires: [] }],
      },
    ]);
  });
});
