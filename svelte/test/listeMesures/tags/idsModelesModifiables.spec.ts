import { describe, expect, it } from 'vitest';
import type {
  PersonnalisationMesure,
  ServiceAvecMesuresAssociees,
} from '../../../lib/listeMesures/listeMesures.d';
import type { MesureSpecifique } from '../../../lib/ui/types.d';
import { idsModelesModifiables } from '../../../lib/listeMesures/tags/idsModelesModifiables';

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

describe('Les modèles de mesure modifiables', () => {
  it('sont ceux qui ont au moins une mesure dans un service modifiable', () => {
    const services = [
      unService('S1', { mesuresAssociees: { M1: {} } }),
      unService('S2', {
        mesuresAssociees: { M1: {}, M2: {} },
        peutEtreModifie: false,
      }),
    ];

    expect(idsModelesModifiables(services)).toEqual(new Set(['M1']));
  });

  it('comprennent les modèles de mesures spécifiques', () => {
    const services = [
      unService('S1', {
        mesuresSpecifiques: [{ id: 'MS1', idModele: 'MOD1' }],
      }),
    ];

    expect(idsModelesModifiables(services)).toEqual(new Set(['MOD1']));
  });
});
