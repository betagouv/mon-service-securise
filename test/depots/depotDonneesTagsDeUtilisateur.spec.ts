import { DepotDonneesTagsDeUtilisateur } from '../../src/depots/depotDonneesTagsDeUtilisateur.ts';
import { PersistanceTS } from '../../src/adaptateurs/persistanceTS.interface.ts';
import { AdaptateurPersistanceMemoireTS } from '../../src/adaptateurs/adaptateurPersistanceMemoireTS.ts';
import { unUUID } from '../constructeurs/UUID.ts';
import { creeDepot as creeDepotAutorisation } from '../../src/depots/depotDonneesAutorisations.js';
import { DepotDonneesAutorisation } from '../../src/depots/depotDonneesAutorisations.interface.ts';
import { unePersistanceMemoire } from '../constructeurs/constructeurAdaptateurPersistanceMemoire.js';
import { uneAutorisation } from '../constructeurs/constructeurAutorisation.js';
import { fabriqueBusPourLesTests } from '../bus/aides/busPourLesTests.js';
import {
  Permissions,
  Rubriques,
} from '../../src/modeles/autorisations/gestionDroits.ts';

const { ECRITURE, LECTURE } = Permissions;
const { SECURISER } = Rubriques;

describe("Le dépôt de données des tags d'un utilisateur", () => {
  let persistance: PersistanceTS;
  let depotAutorisations: DepotDonneesAutorisation;

  beforeEach(() => {
    persistance = new AdaptateurPersistanceMemoireTS();
    depotAutorisations = creeDepotAutorisation({
      adaptateurPersistance: unePersistanceMemoire().construis(),
      busEvenements: fabriqueBusPourLesTests(),
    });
  });

  const unDepot = () =>
    new DepotDonneesTagsDeUtilisateur({ persistance, depotAutorisations });

  describe("sur demande des tags d'un utilisateur", () => {
    const idUtilisateur = unUUID('U');

    it('renvoie les tags dédoublonnés et triés de toutes les mesures de ses services', async () => {
      await depotAutorisations.sauvegardeAutorisation(
        uneAutorisation().deProprietaire(idUtilisateur, unUUID('1')).construis()
      );
      await depotAutorisations.sauvegardeAutorisation(
        uneAutorisation()
          .deContributeur(idUtilisateur, unUUID('2'))
          .avecDroits({ [SECURISER]: ECRITURE })
          .construis()
      );
      await persistance.sauvegardeTagsDesServices([
        {
          idService: unUUID('1'),
          mesures: [
            { idMesure: 'RECENSEMENT.1', tags: ['Pentest', 'API'] },
            { idMesure: 'RECENSEMENT.2', tags: ['Backend'] },
          ],
        },
      ]);
      await persistance.sauvegardeTagsDesServices([
        {
          idService: unUUID('2'),
          mesures: [
            {
              idMesure: 'RECENSEMENT.1',
              tags: ['API', 'Données personnelles'],
            },
          ],
        },
      ]);

      const tags = await unDepot().tagsDeUtilisateur(idUtilisateur);

      expect(tags).toEqual([
        'API',
        'Backend',
        'Données personnelles',
        'Pentest',
      ]);
    });

    it("ignore les services sur lesquels l'utilisateur n'a pas le droit d'écriture sur SÉCURISER", async () => {
      await depotAutorisations.sauvegardeAutorisation(
        uneAutorisation()
          .deContributeur(idUtilisateur, unUUID('1'))
          .avecDroits({ [SECURISER]: LECTURE })
          .construis()
      );
      await persistance.sauvegardeTagsDesServices([
        {
          idService: unUUID('1'),
          mesures: [{ idMesure: 'RECENSEMENT.1', tags: ['Pentest'] }],
        },
      ]);

      const tags = await unDepot().tagsDeUtilisateur(idUtilisateur);

      expect(tags).toEqual([]);
    });

    it("ignore les services auxquels l'utilisateur n'a pas accès", async () => {
      await depotAutorisations.sauvegardeAutorisation(
        uneAutorisation().deProprietaire(unUUID('A'), unUUID('1')).construis()
      );
      await persistance.sauvegardeTagsDesServices([
        {
          idService: unUUID('1'),
          mesures: [{ idMesure: 'RECENSEMENT.1', tags: ['Pentest'] }],
        },
      ]);

      const tags = await unDepot().tagsDeUtilisateur(idUtilisateur);

      expect(tags).toEqual([]);
    });
  });

  describe("sur demande des tags détaillés d'un utilisateur", () => {
    const idUtilisateur = unUUID('U');

    it('renvoie pour chaque tag, les services concernés et le nombre de mesures taguées', async () => {
      await depotAutorisations.sauvegardeAutorisation(
        uneAutorisation().deProprietaire(idUtilisateur, unUUID('1')).construis()
      );
      await depotAutorisations.sauvegardeAutorisation(
        uneAutorisation()
          .deContributeur(idUtilisateur, unUUID('2'))
          .avecDroits({ [SECURISER]: ECRITURE })
          .construis()
      );
      await persistance.sauvegardeTagsDesServices([
        {
          idService: unUUID('1'),
          mesures: [
            { idMesure: 'RECENSEMENT.1', tags: ['Pentest', 'API'] },
            { idMesure: 'RECENSEMENT.2', tags: ['API'] },
          ],
        },
      ]);
      await persistance.sauvegardeTagsDesServices([
        {
          idService: unUUID('2'),
          mesures: [{ idMesure: 'RECENSEMENT.1', tags: ['API'] }],
        },
      ]);

      const tags = await unDepot().tagsDetaillesDeUtilisateur(idUtilisateur);

      expect(tags).toEqual([
        {
          tag: 'API',
          idServices: [unUUID('1'), unUUID('2')],
          nombreMesures: 3,
        },
        { tag: 'Pentest', idServices: [unUUID('1')], nombreMesures: 1 },
      ]);
    });

    it("ignore les services sur lesquels l'utilisateur n'a pas le droit d'écriture sur SÉCURISER", async () => {
      await depotAutorisations.sauvegardeAutorisation(
        uneAutorisation()
          .deContributeur(idUtilisateur, unUUID('1'))
          .avecDroits({ [SECURISER]: LECTURE })
          .construis()
      );
      await persistance.sauvegardeTagsDesServices([
        {
          idService: unUUID('1'),
          mesures: [{ idMesure: 'RECENSEMENT.1', tags: ['Pentest'] }],
        },
      ]);

      const tags = await unDepot().tagsDetaillesDeUtilisateur(idUtilisateur);

      expect(tags).toEqual([]);
    });
  });
});
