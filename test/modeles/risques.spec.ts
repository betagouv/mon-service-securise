import { DonneesRisqueSpecifique } from '../../src/modeles/risqueSpecifique.js';
import Risques from '../../src/modeles/risques.js';
import RisquesSpecifiques from '../../src/modeles/risquesSpecifiques.js';
import { creeReferentiel } from '../../src/referentiel.js';
import { Referentiel } from '../../src/referentiel.interface.ts';
import { unServiceV2 } from '../constructeurs/constructeurService.js';
import { unUUID } from '../constructeurs/UUID.ts';
import { donneesReferentielDeTest } from '../constructeurs/referentielDeTest.ts';

describe('Les risques liés à un service', () => {
  let referentiel: Referentiel;

  beforeEach(() => {
    referentiel = creeReferentiel();
  });

  const donneesRisqueSpecifique = (
    surcharge?: Partial<DonneesRisqueSpecifique>
  ): DonneesRisqueSpecifique => ({
    description: 'Un risque spécifique',
    commentaire: 'Un commentaire',
    id: unUUID('R'),
    niveauGravite: 'nonConcerne',
    niveauVraisemblance: 'vraisemblable',
    intitule: 'un intitulé',
    categories: ['disponibilite'],
    identifiantNumerique: '0001',
    ...surcharge,
  });

  it('agrègent des risques spécifiques', () => {
    const risques = new Risques(
      {
        risquesSpecifiques: [
          donneesRisqueSpecifique({
            description: 'Un risque spécifique',
            commentaire: 'Un commentaire',
          }),
        ],
      },
      referentiel
    );

    expect(risques.risquesSpecifiques).toBeInstanceOf(RisquesSpecifiques);
  });

  describe('sur demande du statut de saisie', () => {
    it("retournent `A_SAISIR` s'il n'y a encore eu aucune saisie", () => {
      const risques = new Risques({});
      expect(risques.statutSaisie()).toEqual(Risques.A_SAISIR);
    });

    it('retournent `COMPLETES` si tous les risques spécifiques sont complètement saisis', () => {
      referentiel.recharge(
        donneesReferentielDeTest({ niveauxGravite: { grave: {} } })
      );
      const risques = new Risques(
        {
          risquesSpecifiques: [
            donneesRisqueSpecifique({
              id: unUUID('R'),
              identifiantNumerique: 'RS1',
              intitule: 'Un risque spécifique',
              niveauGravite: 'grave',
              niveauVraisemblance: 'peuVraisemblable',
            }),
          ],
        },
        referentiel
      );

      expect(risques.statutSaisie()).toEqual(Risques.COMPLETES);
    });

    it("retournent `A_COMPLETER` si au moins un risque spécifique n'a pas de description", () => {
      const risques = new Risques(
        {
          risquesSpecifiques: [
            // @ts-expect-error On force une valeur incorrecte
            { commentaire: 'Un commentaire sans description' },
          ],
        },
        referentiel
      );

      expect(risques.statutSaisie()).toEqual(Risques.A_COMPLETER);
    });
  });

  describe('sur demande de leurs intitulés', () => {
    it("fournissent celui d'un risque général et celui d'un risque spécifique", () => {
      const risques = new Risques(
        {
          risquesSpecifiques: [
            donneesRisqueSpecifique({ intitule: 'Un risque maison' }),
          ],
        },
        referentiel
      );

      const intitules = risques.intitulesParId();

      expect(intitules.get('indisponibiliteService')).toBe(
        referentiel.descriptionRisque('indisponibiliteService')
      );
      expect(intitules.get(unUUID('R'))).toBe('Un risque maison');
    });

    it('les connaissent encore après la migration du service en V2', () => {
      const { risques } = unServiceV2().construis();

      expect(risques.intitulesParId().get('indisponibiliteService')).toBe(
        referentiel.descriptionRisque('indisponibiliteService')
      );
    });
  });
});
