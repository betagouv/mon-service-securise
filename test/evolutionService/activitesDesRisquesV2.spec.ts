import { activitesDesRisquesV2 } from '../../src/evolutionService/activitesDesRisquesV2.ts';

describe('Le calcul des activités des risques V2', () => {
  const general = (surcharge: Record<string, unknown> = {}) => ({
    id: 'R1',
    desactive: false,
    valeurGraviteCalculee: 3,
    valeurGraviteSurchargee: null,
    ...surcharge,
  });

  const specifique = (surcharge: Record<string, unknown> = {}) => ({
    id: 'RS1-haché',
    valeurGravite: 2,
    valeurVraisemblance: 2,
    ...surcharge,
  });

  const lesRisques = (
    date: string,
    risques: { risquesGeneraux?: unknown[]; risquesSpecifiques?: unknown[] }
  ) => ({
    type: 'RISQUES_V2_SERVICE_MODIFIES',
    date: new Date(date),
    donnees: { risquesGeneraux: [], risquesSpecifiques: [], ...risques },
  });

  const activites = (...evenements: ReturnType<typeof lesRisques>[]) =>
    activitesDesRisquesV2(evenements, new Map(), new Map());

  it.each([
    {
      cas: "la désactivation d'un risque général",
      avant: { risquesGeneraux: [general()] },
      apres: { risquesGeneraux: [general({ desactive: true })] },
      attendu: { changement: 'desactivation' },
    },
    {
      cas: "la réactivation d'un risque général",
      avant: { risquesGeneraux: [general({ desactive: true })] },
      apres: { risquesGeneraux: [general()] },
      attendu: { changement: 'reactivation' },
    },
    {
      cas: 'une gravité choisie à la place de la gravité calculée',
      avant: { risquesGeneraux: [general()] },
      apres: { risquesGeneraux: [general({ valeurGraviteSurchargee: 1 })] },
      attendu: { changement: 'gravite', avant: 3, apres: 1 },
    },
    {
      cas: 'le retour à la gravité calculée',
      avant: { risquesGeneraux: [general({ valeurGraviteSurchargee: 1 })] },
      apres: { risquesGeneraux: [general()] },
      attendu: { changement: 'gravite', avant: 1, apres: 3 },
    },
    {
      cas: "un changement de gravité d'un risque spécifique",
      avant: { risquesSpecifiques: [specifique()] },
      apres: { risquesSpecifiques: [specifique({ valeurGravite: 4 })] },
      attendu: { changement: 'gravite', avant: 2, apres: 4 },
    },
    {
      cas: "un changement de vraisemblance d'un risque spécifique",
      avant: { risquesSpecifiques: [specifique()] },
      apres: { risquesSpecifiques: [specifique({ valeurVraisemblance: 1 })] },
      attendu: { changement: 'vraisemblance', avant: 2, apres: 1 },
    },
  ])('signale $cas', ({ avant, apres, attendu }) => {
    const duSecondEtat = activites(
      lesRisques('2026-07-01', avant),
      lesRisques('2026-07-02', apres)
    ).filter(({ date }) => date.startsWith('2026-07-02'));

    expect(duSecondEtat).toHaveLength(1);
    expect(duSecondEtat[0]).toMatchObject(attendu);
  });

  it('ignore une gravité calculée qui change, car elle vient de la description du service', () => {
    const resultat = activites(
      lesRisques('2026-07-01', {
        risquesGeneraux: [general({ valeurGraviteCalculee: 3 })],
      }),
      lesRisques('2026-07-02', {
        risquesGeneraux: [general({ valeurGraviteCalculee: 4 })],
      })
    );

    expect(resultat).toEqual([]);
  });

  it('signale le changement visible dès le premier état connu', () => {
    const resultat = activites(
      lesRisques('2026-07-01', {
        risquesGeneraux: [general({ desactive: true }), general({ id: 'R2' })],
      })
    );

    expect(resultat).toMatchObject([{ changement: 'desactivation' }]);
  });
});
