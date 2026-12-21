import { describe, expect, it } from 'vitest';
import type {
  PersonnalisationMesure,
  ServiceAvecMesuresAssociees,
} from '../../../lib/listeMesures/listeMesures.d';
import type { MesureSpecifique } from '../../../lib/ui/types.d';
import { completionDesTags } from '../../../lib/listeMesures/tags/completionDesTags';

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

describe('La complétion des tags partiels', () => {
  it("ajoute un tag à toutes les mesures d'un même modèle qui ne l'ont pas", () => {
    const services = [
      unService('S1', { mesuresAssociees: { M1: { tags: ['API'] } } }),
      unService('S2', { mesuresAssociees: { M1: {} } }),
    ];

    const { modifications } = completionDesTags(services);

    expect(modifications).toEqual([
      {
        idService: 'S2',
        mesures: [{ idMesure: 'M1', ajoutes: ['API'], retires: [] }],
      },
    ]);
  });

  it("n'ajoute rien quand les tags sont déjà sur tous les services", () => {
    const services = [
      unService('S1', { mesuresAssociees: { M1: { tags: ['API'] } } }),
      unService('S2', { mesuresAssociees: { M1: { tags: ['API'] } } }),
    ];

    const { modifications } = completionDesTags(services);

    expect(modifications).toEqual([]);
  });

  it('ignore les services non modifiables', () => {
    const services = [
      unService('S1', { mesuresAssociees: { M1: { tags: ['API'] } } }),
      unService('S2', {
        mesuresAssociees: { M1: {} },
        peutEtreModifie: false,
      }),
    ];

    const { modifications } = completionDesTags(services);

    expect(modifications).toEqual([]);
  });

  it("utilise l'identifiant de la mesure spécifique dans chaque service", () => {
    const services = [
      unService('S1', {
        mesuresSpecifiques: [{ id: 'MS1', idModele: 'MOD1', tags: ['API'] }],
      }),
      unService('S2', {
        mesuresSpecifiques: [{ id: 'MS2', idModele: 'MOD1', tags: [] }],
      }),
    ];

    const { modifications } = completionDesTags(services);

    expect(modifications).toEqual([
      {
        idService: 'S2',
        mesures: [{ idMesure: 'MS2', ajoutes: ['API'], retires: [] }],
      },
    ]);
  });

  it('compte les tags complétés et les services modifiés', () => {
    const services = [
      unService('S1', {
        mesuresAssociees: { M1: { tags: ['API'] }, M2: { tags: ['Pentest'] } },
      }),
      unService('S2', { mesuresAssociees: { M1: {}, M2: {} } }),
      unService('S3', { mesuresAssociees: { M2: { tags: ['Pentest'] } } }),
    ];

    const { nombreTags, nombreServices } = completionDesTags(services);

    expect(nombreTags).toBe(2);
    expect(nombreServices).toBe(1);
  });
});
