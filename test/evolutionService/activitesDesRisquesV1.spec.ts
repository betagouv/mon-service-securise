import { activitesDesRisquesV1 } from '../../src/evolutionService/activitesDesRisquesV1.ts';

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
});
