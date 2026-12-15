import { DepotDonneesTagsMesures } from '../../src/depots/depotDonneesTagsMesures.ts';
import { PersistanceTS } from '../../src/adaptateurs/persistanceTS.interface.ts';
import { AdaptateurPersistanceMemoireTS } from '../../src/adaptateurs/adaptateurPersistanceMemoireTS.ts';
import { TagsMesure } from '../../src/modeles/tagsMesure.ts';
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

describe('Le dépôt de données des tags de mesures', () => {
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
    new DepotDonneesTagsMesures({ persistance, depotAutorisations });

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
      await persistance.sauvegardeTagsMesures(unUUID('1'), [
        { idMesure: 'RECENSEMENT.1', tags: ['Pentest', 'API'] },
        { idMesure: 'RECENSEMENT.2', tags: ['Backend'] },
      ]);
      await persistance.sauvegardeTagsMesures(unUUID('2'), [
        { idMesure: 'RECENSEMENT.1', tags: ['API', 'Données personnelles'] },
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
      await persistance.sauvegardeTagsMesures(unUUID('1'), [
        { idMesure: 'RECENSEMENT.1', tags: ['Pentest'] },
      ]);

      const tags = await unDepot().tagsDeUtilisateur(idUtilisateur);

      expect(tags).toEqual([]);
    });

    it("ignore les services auxquels l'utilisateur n'a pas accès", async () => {
      await depotAutorisations.sauvegardeAutorisation(
        uneAutorisation().deProprietaire(unUUID('A'), unUUID('1')).construis()
      );
      await persistance.sauvegardeTagsMesures(unUUID('1'), [
        { idMesure: 'RECENSEMENT.1', tags: ['Pentest'] },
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
      await persistance.sauvegardeTagsMesures(unUUID('1'), [
        { idMesure: 'RECENSEMENT.1', tags: ['Pentest', 'API'] },
        { idMesure: 'RECENSEMENT.2', tags: ['API'] },
      ]);
      await persistance.sauvegardeTagsMesures(unUUID('2'), [
        { idMesure: 'RECENSEMENT.1', tags: ['API'] },
      ]);

      const tags = await unDepot().tagsDetaillesDeUtilisateur(idUtilisateur);

      expect(tags).toEqual([
        { tag: 'Pentest', idServices: [unUUID('1')], nombreMesures: 1 },
        {
          tag: 'API',
          idServices: [unUUID('1'), unUUID('2')],
          nombreMesures: 3,
        },
      ]);
    });

    it("ignore les services sur lesquels l'utilisateur n'a pas le droit d'écriture sur SÉCURISER", async () => {
      await depotAutorisations.sauvegardeAutorisation(
        uneAutorisation()
          .deContributeur(idUtilisateur, unUUID('1'))
          .avecDroits({ [SECURISER]: LECTURE })
          .construis()
      );
      await persistance.sauvegardeTagsMesures(unUUID('1'), [
        { idMesure: 'RECENSEMENT.1', tags: ['Pentest'] },
      ]);

      const tags = await unDepot().tagsDetaillesDeUtilisateur(idUtilisateur);

      expect(tags).toEqual([]);
    });
  });

  describe('sur demande des tags des mesures de plusieurs services', () => {
    const idUtilisateur = unUUID('U');

    it("renvoie les tags de chaque mesure taguée de ces services sur lesquels l'utilisateur a le droit d'écriture sur SÉCURISER", async () => {
      await depotAutorisations.sauvegardeAutorisation(
        uneAutorisation().deProprietaire(idUtilisateur, unUUID('1')).construis()
      );
      await depotAutorisations.sauvegardeAutorisation(
        uneAutorisation()
          .deContributeur(idUtilisateur, unUUID('2'))
          .avecDroits({ [SECURISER]: ECRITURE })
          .construis()
      );
      await persistance.sauvegardeTagsMesures(unUUID('1'), [
        { idMesure: 'RECENSEMENT.1', tags: ['Pentest'] },
      ]);
      await persistance.sauvegardeTagsMesures(unUUID('2'), [
        { idMesure: 'RECENSEMENT.2', tags: ['API'] },
      ]);
      await persistance.sauvegardeTagsMesures(unUUID('3'), [
        { idMesure: 'RECENSEMENT.1', tags: ['Autre'] },
      ]);

      const tags = await unDepot().tagsDesMesuresDesServices(idUtilisateur, [
        unUUID('1'),
        unUUID('2'),
      ]);

      expect(tags).toHaveLength(2);
      tags.forEach((t) => expect(t).toBeInstanceOf(TagsMesure));
      expect(tags.map((t) => t.donnees())).toEqual([
        {
          idService: unUUID('1'),
          idMesure: 'RECENSEMENT.1',
          tags: ['Pentest'],
        },
        { idService: unUUID('2'), idMesure: 'RECENSEMENT.2', tags: ['API'] },
      ]);
    });

    it("ignore les services demandés sur lesquels l'utilisateur n'a pas le droit d'écriture sur SÉCURISER", async () => {
      await depotAutorisations.sauvegardeAutorisation(
        uneAutorisation()
          .deContributeur(idUtilisateur, unUUID('1'))
          .avecDroits({ [SECURISER]: LECTURE })
          .construis()
      );
      await persistance.sauvegardeTagsMesures(unUUID('1'), [
        { idMesure: 'RECENSEMENT.1', tags: ['Pentest'] },
      ]);

      const tags = await unDepot().tagsDesMesuresDesServices(idUtilisateur, [
        unUUID('1'),
      ]);

      expect(tags).toEqual([]);
    });

    it("ignore les services demandés auxquels l'utilisateur n'a pas accès", async () => {
      await depotAutorisations.sauvegardeAutorisation(
        uneAutorisation().deProprietaire(unUUID('A'), unUUID('1')).construis()
      );
      await persistance.sauvegardeTagsMesures(unUUID('1'), [
        { idMesure: 'RECENSEMENT.1', tags: ['Pentest'] },
      ]);

      const tags = await unDepot().tagsDesMesuresDesServices(idUtilisateur, [
        unUUID('1'),
      ]);

      expect(tags).toEqual([]);
    });
  });

  describe("sur demande de sauvegarde des tags d'une mesure", () => {
    it('persiste les tags', async () => {
      const tags = TagsMesure.hydrate(unUUID('1'), {
        idMesure: 'RECENSEMENT.1',
        tags: ['Backend'],
      });

      await unDepot().sauvegarde(unUUID('1'), [tags]);

      const tagsPersistes = await persistance.lisTagsMesuresDesServices([
        unUUID('1'),
      ]);
      expect(tagsPersistes).toEqual([
        {
          idService: unUUID('1'),
          idMesure: 'RECENSEMENT.1',
          tags: ['Backend'],
        },
      ]);
    });

    it('persiste les tags de plusieurs mesures', async () => {
      await unDepot().sauvegarde(unUUID('1'), [
        TagsMesure.hydrate(unUUID('1'), {
          idMesure: 'RECENSEMENT.1',
          tags: ['Backend'],
        }),
        TagsMesure.hydrate(unUUID('1'), {
          idMesure: 'RECENSEMENT.2',
          tags: ['Frontend'],
        }),
      ]);

      const tagsPersistes = await persistance.lisTagsMesuresDesServices([
        unUUID('1'),
      ]);
      expect(tagsPersistes).toEqual([
        {
          idService: unUUID('1'),
          idMesure: 'RECENSEMENT.1',
          tags: ['Backend'],
        },
        {
          idService: unUUID('1'),
          idMesure: 'RECENSEMENT.2',
          tags: ['Frontend'],
        },
      ]);
    });

    it("remplace les tags d'une mesure déjà taguée", async () => {
      const tags = TagsMesure.hydrate(unUUID('1'), {
        idMesure: 'RECENSEMENT.1',
        tags: ['Backend'],
      });
      await unDepot().sauvegarde(unUUID('1'), [tags]);

      tags.applique(['Frontend']);
      await unDepot().sauvegarde(unUUID('1'), [tags]);

      const tagsPersistes = await persistance.lisTagsMesuresDesServices([
        unUUID('1'),
      ]);
      expect(tagsPersistes).toEqual([
        {
          idService: unUUID('1'),
          idMesure: 'RECENSEMENT.1',
          tags: ['Frontend'],
        },
      ]);
    });
  });
});
