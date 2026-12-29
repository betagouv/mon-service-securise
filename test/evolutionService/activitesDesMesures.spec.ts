import { activitesDesMesures } from '../../src/evolutionService/activitesDesMesures.ts';
import ActiviteMesure, {
  IdMesure,
  TypeActiviteMesure,
} from '../../src/modeles/activiteMesure.ts';
import Mesures from '../../src/modeles/mesures.ts';
import { DonneesMesureSpecifique } from '../../src/modeles/mesureSpecifique.ts';
import { creeReferentiel } from '../../src/referentiel.ts';
import { unService } from '../constructeurs/constructeurService.js';
import { unUtilisateur } from '../constructeurs/constructeurUtilisateur.js';
import { unUUID } from '../constructeurs/UUID.ts';

describe('Le calcul des activités des mesures', () => {
  const referentiel = creeReferentiel();
  const idCamille = unUUID('C');
  const idSacha = unUUID('S');
  const idSpecifique = unUUID('M');

  let activitesMesure: ActiviteMesure[];
  let mesuresSpecifiques: DonneesMesureSpecifique[];

  const uneActivite = (
    type: TypeActiviteMesure,
    details: Record<string, unknown>,
    surcharge: Partial<ActiviteMesure> = {}
  ) =>
    new ActiviteMesure({
      idActeur: idCamille,
      idService: unUUID('1'),
      idMesure: 'audit' as IdMesure,
      type,
      typeMesure: 'generale',
      details,
      date: new Date('2026-02-01T10:00:00Z'),
      ...surcharge,
    });

  const activites = () =>
    activitesDesMesures(
      unService(referentiel)
        .avecMesures(new Mesures({ mesuresSpecifiques }, referentiel))
        .ajouteUnContributeur(
          unUtilisateur().avecId(idCamille).quiSAppelle('Camille Martin')
            .donnees
        )
        .ajouteUnContributeur(
          unUtilisateur().avecId(idSacha).quiSAppelle('Sacha Bernard').donnees
        )
        .construis(),
      activitesMesure
    );

  beforeEach(() => {
    activitesMesure = [];
    mesuresSpecifiques = [];
  });

  it("fournit la date, la mesure, l'auteur et le changement", () => {
    activitesMesure = [
      uneActivite('miseAJourStatut', {
        ancienneValeur: 'aLancer',
        nouvelleValeur: 'fait',
      }),
    ];

    expect(activites()).toEqual([
      {
        categorie: 'mesures',
        date: '2026-02-01T10:00:00.000Z',
        idMesure: 'audit',
        intitule: referentiel.mesure('audit').description,
        auteur: 'Camille Martin',
        propriete: 'statut',
        avant: 'aLancer',
        apres: 'fait',
      },
    ]);
  });

  it.each<{
    type: TypeActiviteMesure;
    details: Record<string, unknown>;
    attendu: Record<string, unknown>;
  }>([
    {
      type: 'ajoutStatut',
      details: { nouvelleValeur: 'fait' },
      attendu: { propriete: 'statut', apres: 'fait' },
    },
    {
      type: 'ajoutPriorite',
      details: { nouvelleValeur: 'p1' },
      attendu: { propriete: 'priorite', apres: 'p1' },
    },
    {
      type: 'miseAJourPriorite',
      details: { ancienneValeur: 'p1', nouvelleValeur: 'p2' },
      attendu: { propriete: 'priorite', avant: 'p1', apres: 'p2' },
    },
    {
      type: 'ajoutEcheance',
      details: { nouvelleValeur: '2026-05-01' },
      attendu: { propriete: 'echeance', apres: '2026-05-01' },
    },
    {
      type: 'miseAJourEcheance',
      details: { ancienneValeur: '2026-05-01', nouvelleValeur: '2026-06-01' },
      attendu: {
        propriete: 'echeance',
        avant: '2026-05-01',
        apres: '2026-06-01',
      },
    },
    {
      type: 'suppressionEcheance',
      details: { ancienneValeur: '2026-05-01' },
      attendu: { propriete: 'echeance', avant: '2026-05-01' },
    },
    {
      type: 'ajoutResponsable',
      details: { valeur: idSacha },
      attendu: { propriete: 'responsable', apres: 'Sacha Bernard' },
    },
    {
      type: 'suppressionResponsable',
      details: { valeur: idSacha },
      attendu: { propriete: 'responsable', avant: 'Sacha Bernard' },
    },
  ])('décrit le changement « $type »', ({ type, details, attendu }) => {
    activitesMesure = [uneActivite(type, details)];

    const [{ propriete, avant, apres }] = activites() as Array<
      Record<string, unknown>
    >;

    expect({ propriete, avant, apres }).toEqual(attendu);
  });

  it("signale l'ajout d'un commentaire, sans fournir son contenu", () => {
    activitesMesure = [
      uneActivite('ajoutCommentaire', { contenu: 'Un échange' }),
    ];

    expect(activites()).toEqual([
      {
        categorie: 'mesures',
        date: '2026-02-01T10:00:00.000Z',
        idMesure: 'audit',
        intitule: referentiel.mesure('audit').description,
        auteur: 'Camille Martin',
        propriete: 'commentaire',
      },
    ]);
  });

  it("fournit l'intitulé d'une mesure spécifique", () => {
    mesuresSpecifiques = [
      {
        id: idSpecifique,
        description: 'Ma mesure',
        categorie: 'gouvernance',
        statut: 'fait',
      },
    ];
    activitesMesure = [
      uneActivite(
        'ajoutStatut',
        { nouvelleValeur: 'fait' },
        { idMesure: idSpecifique }
      ),
    ];

    expect(activites()).toMatchObject([{ intitule: 'Ma mesure' }]);
  });

  it("n'a pas d'intitulé pour une mesure supprimée depuis", () => {
    activitesMesure = [
      uneActivite(
        'ajoutStatut',
        { nouvelleValeur: 'fait' },
        { idMesure: idSpecifique }
      ),
    ];

    const [activite] = activites();

    expect(activite).toMatchObject({ idMesure: idSpecifique });
    expect(activite).toHaveProperty('intitule', undefined);
  });

  it("n'a pas d'auteur si la personne n'est plus contributrice du service", () => {
    activitesMesure = [
      uneActivite(
        'ajoutStatut',
        { nouvelleValeur: 'fait' },
        { idActeur: unUUID('X') }
      ),
    ];

    const [activite] = activites();

    expect(activite).toHaveProperty('auteur', undefined);
  });
});
