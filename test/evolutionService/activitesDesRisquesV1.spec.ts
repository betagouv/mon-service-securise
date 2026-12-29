import {
  activitesDesRisquesV1,
  intitulesDesRisquesV1,
} from '../../src/evolutionService/activitesDesRisquesV1.ts';
import Risques from '../../src/modeles/risques.ts';
import { creeReferentiel } from '../../src/referentiel.ts';
import {
  unService,
  unServiceV2,
} from '../constructeurs/constructeurService.js';
import { unUUID } from '../constructeurs/UUID.ts';

describe('Le calcul des activités des risques V1', () => {
  const unRisque = (niveaux: Record<string, unknown> = {}) => ({
    id: 'R1',
    niveauGravite: 'minime',
    niveauVraisemblance: 'vraisemblable',
    ...niveaux,
  });

  const lesRisques = (
    date: string,
    risques: { risquesGeneraux?: unknown[]; risquesSpecifiques?: unknown[] }
  ) => ({
    type: 'RISQUES_SERVICE_MODIFIES',
    date: new Date(date),
    donnees: { risquesGeneraux: [], risquesSpecifiques: [], ...risques },
  });

  const activitesDuSecondEtat = (avant: object, apres: object) =>
    activitesDesRisquesV1(
      [lesRisques('2026-01-01', avant), lesRisques('2026-01-02', apres)],
      new Map(),
      new Map()
    ).filter(({ date }) => date.startsWith('2026-01-02'));

  it.each([
    {
      cas: "la première gravité d'un risque général",
      avant: {},
      apres: { risquesGeneraux: [unRisque({ niveauVraisemblance: '' })] },
      attendu: { changement: 'gravite', avant: undefined, apres: 'minime' },
    },
    {
      cas: 'une vraisemblance renseignée après la gravité',
      avant: { risquesGeneraux: [unRisque({ niveauVraisemblance: '' })] },
      apres: { risquesGeneraux: [unRisque()] },
      attendu: {
        changement: 'vraisemblance',
        avant: undefined,
        apres: 'vraisemblable',
      },
    },
    {
      cas: "un changement de gravité d'un risque général",
      avant: { risquesGeneraux: [unRisque()] },
      apres: { risquesGeneraux: [unRisque({ niveauGravite: 'grave' })] },
      attendu: { changement: 'gravite', avant: 'minime', apres: 'grave' },
    },
    {
      cas: "un changement de gravité d'un risque spécifique",
      avant: { risquesSpecifiques: [unRisque()] },
      apres: { risquesSpecifiques: [unRisque({ niveauGravite: 'critique' })] },
      attendu: { changement: 'gravite', avant: 'minime', apres: 'critique' },
    },
  ])('signale $cas', ({ avant, apres, attendu }) => {
    const activites = activitesDuSecondEtat(avant, apres);

    expect(activites).toHaveLength(1);
    expect(activites[0]).toMatchObject(attendu);
  });

  it.each([
    {
      cas: 'vide',
      risque: unRisque({ niveauGravite: '', niveauVraisemblance: '' }),
    },
    { cas: 'absent', risque: { id: 'R1' } },
  ])('ignore un risque enregistré avec un niveau $cas', ({ risque }) => {
    expect(activitesDuSecondEtat({}, { risquesGeneraux: [risque] })).toEqual(
      []
    );
  });

  it("ignore un niveau vide qui devient absent, car il n'est toujours pas renseigné", () => {
    const vide = unRisque({ niveauGravite: '', niveauVraisemblance: '' });

    expect(
      activitesDuSecondEtat(
        { risquesGeneraux: [vide] },
        { risquesGeneraux: [{ id: 'R1' }] }
      )
    ).toEqual([]);
  });

  describe('pour leurs intitulés', () => {
    const referentiel = creeReferentiel();
    const idGeneral = 'indisponibiliteService';

    it("fournit celui d'un risque général et celui d'un risque spécifique", () => {
      const idSpecifique = unUUID('R');
      const service = unService(referentiel)
        .avecRisques(
          new Risques(
            {
              risquesSpecifiques: [
                {
                  id: idSpecifique,
                  intitule: 'Un risque maison',
                  identifiantNumerique: 'RS1',
                  categories: ['disponibilite'],
                  niveauGravite: 'minime',
                  niveauVraisemblance: 'vraisemblable',
                },
              ],
            },
            referentiel
          )
        )
        .construis();

      const intitules = intitulesDesRisquesV1(service);

      expect(intitules.get(idGeneral)).toBe(
        referentiel.descriptionRisque(idGeneral)
      );
      expect(intitules.get(idSpecifique)).toBe('Un risque maison');
    });

    it('les connaît encore après la migration du service en V2', () => {
      const intitules = intitulesDesRisquesV1(unServiceV2().construis());

      expect(intitules.get(idGeneral)).toBe(
        referentiel.descriptionRisque(idGeneral)
      );
    });
  });
});
