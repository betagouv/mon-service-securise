import { homologationsPrecedentes } from '../../../src/modeles/objetsPowerpoint/homologationsPrecedentes.js';
import Dossiers from '../../../src/modeles/dossiers.js';
import { DonneesDossier } from '../../../src/modeles/dossier.js';
import { DonneesAvis } from '../../../src/modeles/avis.js';
import { creeReferentielV2 } from '../../../src/referentielV2.js';
import { unDossier } from '../../constructeurs/constructeurDossier.js';

describe('Les homologations précédentes présentées à la commission', () => {
  const referentiel = creeReferentielV2();
  const maintenant = new Date('2026-12-22T10:00:00.000Z');

  const unDossierFinalise = (
    surcharge: Partial<DonneesDossier> = {}
  ): DonneesDossier => ({
    ...unDossier(referentiel).quiEstComplet().donnees,
    ...surcharge,
  });

  const unAvis = (avis: Partial<DonneesAvis> = {}): Partial<DonneesAvis> => ({
    collaborateurs: ['Jean Dupond'],
    statut: 'favorable',
    dureeValidite: 'unAn',
    ...avis,
  });

  const presente = (...dossiers: DonneesDossier[]) =>
    homologationsPrecedentes(
      new Dossiers({ dossiers }, referentiel),
      referentiel,
      maintenant
    );

  const presenteLesAvis = (...avis: Partial<DonneesAvis>[]) =>
    presente(unDossierFinalise({ avecAvis: true, avis }))[0];

  it("donnent la décision, l'autorité, l'indice cyber, l'avis et les réserves", () => {
    const homologations = presente(
      unDossierFinalise({
        decision: { dateHomologation: '2025-03-12', dureeValidite: 'deuxAns' },
        autorite: { nom: 'Jeanne Martin', fonction: 'Directrice générale' },
        indiceCyber: 3.84,
        avis: [
          unAvis({
            statut: 'favorableAvecReserve',
            commentaires: 'Activer la double authentification',
          }),
        ],
      })
    );

    expect(homologations).toEqual([
      {
        decision: 'Homologuée',
        date: 'le 12/03/2025',
        validite: "pour 2 ans, jusqu'au 12/03/2027",
        autorite: { nom: 'Jeanne Martin', fonction: 'Directrice générale' },
        indiceCyber: '3,8 / 5',
        avis: ['Favorable avec réserve'],
        reserves: 'Favorable avec réserve : Activer la double authentification',
      },
    ]);
  });

  it("sont vides quand aucun dossier n'est finalisé", () => {
    expect(presente(unDossier(referentiel).donnees)).toEqual([]);
  });

  it('ignorent le dossier courant', () => {
    const homologations = presente(
      unDossierFinalise(),
      unDossier(referentiel).donnees
    );

    expect(homologations).toHaveLength(1);
  });

  it('vont de la plus récente à la plus ancienne, refus compris', () => {
    const homologations = presente(
      unDossierFinalise({
        archive: true,
        decision: { dateHomologation: '2021-02-04', dureeValidite: 'troisAns' },
      }),
      unDossierFinalise({
        decision: { dateHomologation: '2023-02-04', dureeValidite: 'unAn' },
      }),
      unDossierFinalise({
        archive: true,
        decision: { dateHomologation: '2022-11-15', refusee: true },
      })
    );

    expect(homologations.map(({ date }) => date)).toEqual([
      'le 04/02/2023',
      'le 15/11/2022',
      'le 04/02/2021',
    ]);
  });

  it("indiquent qu'une homologation est échue à la date de génération", () => {
    const [homologation] = presente(
      unDossierFinalise({
        decision: { dateHomologation: '2023-02-04', dureeValidite: 'deuxAns' },
      })
    );

    expect(homologation.validite).toBe('pour 2 ans, échue le 04/02/2025');
  });

  it("n'ont pas de validité en cas de refus", () => {
    const [homologation] = presente(
      unDossierFinalise({
        decision: { dateHomologation: '2022-11-15', refusee: true },
      })
    );

    expect(homologation.decision).toBe('Refusée');
    expect(homologation.date).toBe('le 15/11/2022');
    expect(homologation.validite).toBeUndefined();
  });

  it("écrivent les dates à l'heure de Paris", () => {
    const [homologation] = presente(
      unDossierFinalise({
        decision: {
          dateHomologation: '2025-03-11T23:00:00.000Z',
          dureeValidite: 'unAn',
        },
      })
    );

    expect(homologation.date).toBe('le 12/03/2025');
  });

  describe("concernant l'indice cyber", () => {
    it("affichent un tiret quand il n'a pas été figé", () => {
      const [homologation] = presente(
        unDossierFinalise({ indiceCyber: undefined })
      );

      expect(homologation.indiceCyber).toBe('—');
    });

    it('affichent un indice à zéro', () => {
      const [homologation] = presente(unDossierFinalise({ indiceCyber: 0 }));

      expect(homologation.indiceCyber).toBe('0,0 / 5');
    });
  });

  describe('concernant les avis', () => {
    it('regroupent les avis de même statut en les comptant', () => {
      const { avis } = presenteLesAvis(
        unAvis(),
        unAvis({ statut: 'defavorable' }),
        unAvis()
      );

      expect(avis).toEqual(['Favorable (2)', 'Défavorable']);
    });

    it("indiquent qu'aucun avis n'a été saisi", () => {
      const [homologation] = presente(
        unDossierFinalise({ avecAvis: false, avis: [] })
      );

      expect(homologation.avis).toEqual(['Aucun avis saisi']);
      expect(homologation.reserves).toBe('—');
    });

    it('signalent une homologation importée, en gardant son autorité', () => {
      const [homologation] = presente(
        unDossierFinalise({
          importe: true,
          avecAvis: false,
          avis: [],
          autorite: { nom: 'Jeanne Martin', fonction: 'Directrice générale' },
        })
      );

      expect(homologation.avis).toEqual([
        'Importée, avis non saisis dans MonServiceSécurisé',
      ]);
      expect(homologation.reserves).toBe('—');
      expect(homologation.autorite).toEqual({
        nom: 'Jeanne Martin',
        fonction: 'Directrice générale',
      });
    });
  });

  describe('concernant les réserves', () => {
    it('écrivent un paragraphe par commentaire, préfixé par le statut de son avis', () => {
      const { reserves } = presenteLesAvis(
        unAvis({ commentaires: 'Prévoir un audit' }),
        unAvis({ statut: 'defavorable', commentaires: 'Pas de sauvegarde' })
      );

      expect(reserves).toBe(
        'Favorable : Prévoir un audit\nDéfavorable : Pas de sauvegarde'
      );
    });

    it('ignorent les avis sans commentaire', () => {
      const { reserves } = presenteLesAvis(
        unAvis(),
        unAvis({ commentaires: '  ' }),
        unAvis({ statut: 'defavorable', commentaires: 'Pas de sauvegarde' })
      );

      expect(reserves).toBe('Défavorable : Pas de sauvegarde');
    });

    it("affichent un tiret quand aucun avis n'a de commentaire", () => {
      expect(presenteLesAvis(unAvis()).reserves).toBe('—');
    });

    it('écrivent sur une seule ligne un commentaire qui en compte plusieurs', () => {
      const { reserves } = presenteLesAvis(
        unAvis({ commentaires: 'Prévoir un audit\r\n\net des sauvegardes' })
      );

      expect(reserves).toBe('Favorable : Prévoir un audit et des sauvegardes');
    });

    it('gardent en entier un texte de 200 caractères', () => {
      const commentaires = 'a'.repeat(200 - 'Favorable : '.length);

      const { reserves } = presenteLesAvis(unAvis({ commentaires }));

      expect(reserves).toBe(`Favorable : ${commentaires}`);
    });

    it("coupent l'ensemble des commentaires à 200 caractères, à la fin d'un mot", () => {
      const commentaires = 'sauvegarde '.repeat(12).trim();

      const { reserves } = presenteLesAvis(
        unAvis({ commentaires }),
        unAvis({ commentaires })
      );

      expect(reserves.length).toBeLessThanOrEqual(200);
      expect(reserves).toMatch(/ sauvegarde…$/);
    });
  });
});
