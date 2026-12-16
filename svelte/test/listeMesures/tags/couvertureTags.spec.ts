import { describe, expect, it } from 'vitest';
import type {
  PersonnalisationMesure,
  ServiceAvecMesuresAssociees,
} from '../../../lib/listeMesures/listeMesures.d';
import type { MesureSpecifique } from '../../../lib/ui/types.d';
import {
  complementDeCouverture,
  couvertureParModele,
} from '../../../lib/listeMesures/tags/couvertureTags';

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

describe('La couverture des tags de mesures', () => {
  describe('par modèle de mesure', () => {
    it('compte les services qui portent chaque tag, parmi ceux qui ont la mesure', () => {
      const services = [
        unService('S1', {
          mesuresAssociees: { M1: { tags: ['API', 'Pentest'] } },
        }),
        unService('S2', { mesuresAssociees: { M1: { tags: ['API'] } } }),
        unService('S3', { mesuresAssociees: { M1: { tags: [] } } }),
      ];

      expect(couvertureParModele(services).M1).toEqual([
        { tag: 'API', nombreServices: 2, nombreServicesPossibles: 3 },
        { tag: 'Pentest', nombreServices: 1, nombreServicesPossibles: 3 },
      ]);
    });

    it('regroupe les mesures spécifiques des différents services par leur modèle', () => {
      const services = [
        unService('S1', {
          mesuresSpecifiques: [{ id: 'MS-1', idModele: 'MOD', tags: ['RGPD'] }],
        }),
        unService('S2', {
          mesuresSpecifiques: [{ id: 'MS-2', idModele: 'MOD', tags: [] }],
        }),
      ];

      expect(couvertureParModele(services).MOD).toEqual([
        { tag: 'RGPD', nombreServices: 1, nombreServicesPossibles: 2 },
      ]);
    });

    it('ignore les mesures spécifiques qui ne sont rattachées à aucun modèle', () => {
      const services = [
        unService('S1', {
          mesuresSpecifiques: [{ id: 'MS-LIBRE', tags: ['RGPD'] }],
        }),
      ];

      expect(couvertureParModele(services)).toEqual({});
    });

    it("ignore les services que l'utilisateur ne peut pas modifier", () => {
      const services = [
        unService('S1', { mesuresAssociees: { M1: { tags: ['API'] } } }),
        unService('S2', {
          mesuresAssociees: { M1: { tags: ['Pentest'] } },
          peutEtreModifie: false,
        }),
      ];

      expect(couvertureParModele(services).M1).toEqual([
        { tag: 'API', nombreServices: 1, nombreServicesPossibles: 1 },
      ]);
    });

    it('trie les tags par ordre alphabétique', () => {
      const services = [
        unService('S1', {
          mesuresAssociees: { M1: { tags: ['Zèbre', 'élan', 'API'] } },
        }),
      ];

      const tags = couvertureParModele(services).M1.map(({ tag }) => tag);
      expect(tags).toEqual(['API', 'élan', 'Zèbre']);
    });
  });

  describe("sur demande du complément d'affichage d'un tag", () => {
    it('indique la part des services qui portent un tag partiel', () => {
      expect(
        complementDeCouverture({
          tag: 'Prioritaire',
          nombreServices: 2,
          nombreServicesPossibles: 8,
        })
      ).toBe('2/8 services');
    });

    it("n'indique rien pour un tag présent sur tous les services", () => {
      expect(
        complementDeCouverture({
          tag: 'Prioritaire',
          nombreServices: 8,
          nombreServicesPossibles: 8,
        })
      ).toBeUndefined();
    });
  });
});
