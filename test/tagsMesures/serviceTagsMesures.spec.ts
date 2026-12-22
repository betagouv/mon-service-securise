import { ServiceTagsMesures } from '../../src/tagsMesures/serviceTagsMesures.ts';
import { DepotDonnees } from '../../src/depotDonnees.interface.ts';
import { TagsDuService } from '../../src/modeles/tagsDuService.ts';
import { DonneesTagsMesure } from '../../src/modeles/tagsMesure.ts';
import { UUID } from '../../src/typesBasiques.ts';
import { depotVide } from '../depots/depotVide.js';
import { fabriqueBusPourLesTests } from '../bus/aides/busPourLesTests.js';
import BusEvenements from '../../src/bus/busEvenements.js';
import { EvenementTagMesureAjoute } from '../../src/bus/evenementTagMesureAjoute.ts';
import { EvenementTagMesureRetire } from '../../src/bus/evenementTagMesureRetire.ts';
import { uneAutorisation } from '../constructeurs/constructeurAutorisation.js';
import { unUUID } from '../constructeurs/UUID.ts';
import { ErreurDroitsInsuffisantsPourModifierLesTags } from '../../src/erreurs.ts';
import {
  Permissions,
  Rubriques,
} from '../../src/modeles/autorisations/gestionDroits.ts';

const { LECTURE } = Permissions;
const { SECURISER } = Rubriques;

describe('Le service des tags de mesures', () => {
  const idUtilisateur = unUUID('U');
  const idServiceEnEcriture = unUUID('1');
  const idServiceEnLecture = unUUID('2');
  const idServiceSansLeTag = unUUID('3');
  let depotDonnees: DepotDonnees;
  let busEvenements: ReturnType<typeof fabriqueBusPourLesTests>;

  const tagsPersistesDe = async (idService: UUID) =>
    (await depotDonnees.tagsDuService(idService)).donnees().mesures;

  const persisteLesTags = async (
    idService: UUID,
    mesures: DonneesTagsMesure[]
  ) =>
    depotDonnees.sauvegardeTagsDesServices([
      TagsDuService.hydrate(idService, mesures),
    ]);

  beforeEach(async () => {
    depotDonnees = await depotVide();
    busEvenements = fabriqueBusPourLesTests();
    await depotDonnees.sauvegardeAutorisation(
      uneAutorisation()
        .deProprietaire(idUtilisateur, idServiceEnEcriture)
        .construis()
    );
    await depotDonnees.sauvegardeAutorisation(
      uneAutorisation()
        .deContributeur(idUtilisateur, idServiceEnLecture)
        .avecDroits({ [SECURISER]: LECTURE })
        .construis()
    );
    await depotDonnees.sauvegardeAutorisation(
      uneAutorisation()
        .deProprietaire(idUtilisateur, idServiceSansLeTag)
        .construis()
    );
    await persisteLesTags(idServiceEnEcriture, [
      { idMesure: 'RECENSEMENT.1', tags: ['API', 'Pentest'] },
    ]);
    await persisteLesTags(idServiceEnLecture, [
      { idMesure: 'RECENSEMENT.1', tags: ['API'] },
    ]);
    await persisteLesTags(idServiceSansLeTag, [
      { idMesure: 'RECENSEMENT.1', tags: ['Backend'] },
    ]);
  });

  const unService = () =>
    new ServiceTagsMesures({
      depotDonnees,
      busEvenements: busEvenements as unknown as BusEvenements,
    });

  const evenementsPublies = (
    typeEvenement:
      typeof EvenementTagMesureAjoute | typeof EvenementTagMesureRetire
  ) => busEvenements.recupereEvenements(typeEvenement);

  const espionneLesSauvegardes = () => {
    const servicesSauvegardes: UUID[] = [];
    const sauvegardeOriginale = depotDonnees.sauvegardeTagsDesServices;
    depotDonnees.sauvegardeTagsDesServices = async (tagsDesServices) => {
      servicesSauvegardes.push(...tagsDesServices.map((t) => t.idService));
      return sauvegardeOriginale(tagsDesServices);
    };
    return servicesSauvegardes;
  };

  describe("sur demande de renommage d'un tag", () => {
    it("renomme le tag dans les services où l'utilisateur peut sécuriser", async () => {
      await unService().renomme(idUtilisateur, 'API', 'Interface API');

      expect(await tagsPersistesDe(idServiceEnEcriture)).toEqual([
        { idMesure: 'RECENSEMENT.1', tags: ['Interface API', 'Pentest'] },
      ]);
    });

    it("ne touche pas aux services où l'utilisateur ne peut que lire", async () => {
      await unService().renomme(idUtilisateur, 'API', 'Interface API');

      expect(await tagsPersistesDe(idServiceEnLecture)).toEqual([
        { idMesure: 'RECENSEMENT.1', tags: ['API'] },
      ]);
    });

    it('ne réécrit que les services qui portent le tag', async () => {
      const servicesSauvegardes = espionneLesSauvegardes();

      await unService().renomme(idUtilisateur, 'API', 'Interface API');

      expect(servicesSauvegardes).toEqual([idServiceEnEcriture]);
    });

    it("ne publie aucun événement d'ajout ou de retrait", async () => {
      await unService().renomme(idUtilisateur, 'API', 'Interface API');

      expect(evenementsPublies(EvenementTagMesureAjoute)).toEqual([]);
      expect(evenementsPublies(EvenementTagMesureRetire)).toEqual([]);
    });
  });

  describe("sur demande de suppression d'un tag", () => {
    it("retire le tag des services où l'utilisateur peut sécuriser", async () => {
      await unService().supprime(idUtilisateur, 'API');

      expect(await tagsPersistesDe(idServiceEnEcriture)).toEqual([
        { idMesure: 'RECENSEMENT.1', tags: ['Pentest'] },
      ]);
    });

    it("ne touche pas aux services où l'utilisateur ne peut que lire", async () => {
      await unService().supprime(idUtilisateur, 'API');

      expect(await tagsPersistesDe(idServiceEnLecture)).toEqual([
        { idMesure: 'RECENSEMENT.1', tags: ['API'] },
      ]);
    });

    it('ne réécrit que les services qui portent le tag', async () => {
      const servicesSauvegardes = espionneLesSauvegardes();

      await unService().supprime(idUtilisateur, 'API');

      expect(servicesSauvegardes).toEqual([idServiceEnEcriture]);
    });

    it('publie un retrait pour chaque mesure qui portait le tag', async () => {
      await unService().supprime(idUtilisateur, 'API');

      expect(evenementsPublies(EvenementTagMesureRetire)).toEqual([
        new EvenementTagMesureRetire({
          idService: idServiceEnEcriture,
          idMesure: 'RECENSEMENT.1',
        }),
      ]);
      expect(evenementsPublies(EvenementTagMesureAjoute)).toEqual([]);
    });
  });

  describe("sur demande d'application des tags aux mesures d'un service", () => {
    it('remplace les tags des mesures reçues et conserve ceux des autres mesures', async () => {
      await persisteLesTags(idServiceEnEcriture, [
        { idMesure: 'RECENSEMENT.1', tags: ['API'] },
        { idMesure: 'RECENSEMENT.2', tags: ['Pentest'] },
      ]);

      await unService().applique(idServiceEnEcriture, [
        { idMesure: 'RECENSEMENT.1', tags: ['Backend'] },
      ]);

      expect(await tagsPersistesDe(idServiceEnEcriture)).toEqual([
        { idMesure: 'RECENSEMENT.1', tags: ['Backend'] },
        { idMesure: 'RECENSEMENT.2', tags: ['Pentest'] },
      ]);
    });

    it('publie un événement par tag réellement ajouté ou retiré', async () => {
      await unService().applique(idServiceEnEcriture, [
        { idMesure: 'RECENSEMENT.1', tags: ['API', 'Backend', 'Frontend'] },
      ]);

      expect(evenementsPublies(EvenementTagMesureAjoute)).toEqual([
        new EvenementTagMesureAjoute({
          idService: idServiceEnEcriture,
          idMesure: 'RECENSEMENT.1',
        }),
        new EvenementTagMesureAjoute({
          idService: idServiceEnEcriture,
          idMesure: 'RECENSEMENT.1',
        }),
      ]);
      expect(evenementsPublies(EvenementTagMesureRetire)).toEqual([
        new EvenementTagMesureRetire({
          idService: idServiceEnEcriture,
          idMesure: 'RECENSEMENT.1',
        }),
      ]);
    });
  });

  describe('sur demande de modification des tags de plusieurs services', () => {
    it('ajoute et retire les tags demandés sur les mesures de chaque service', async () => {
      await unService().modifie(idUtilisateur, [
        {
          idService: idServiceEnEcriture,
          mesures: [
            {
              idMesure: 'RECENSEMENT.1',
              ajoutes: ['Backend'],
              retires: ['API'],
            },
          ],
        },
        {
          idService: idServiceSansLeTag,
          mesures: [
            { idMesure: 'RECENSEMENT.1', ajoutes: ['API'], retires: [] },
          ],
        },
      ]);

      expect(await tagsPersistesDe(idServiceEnEcriture)).toEqual([
        { idMesure: 'RECENSEMENT.1', tags: ['Pentest', 'Backend'] },
      ]);
      expect(await tagsPersistesDe(idServiceSansLeTag)).toEqual([
        { idMesure: 'RECENSEMENT.1', tags: ['Backend', 'API'] },
      ]);
    });

    it('publie un événement par tag réellement ajouté ou retiré', async () => {
      await unService().modifie(idUtilisateur, [
        {
          idService: idServiceEnEcriture,
          mesures: [
            {
              idMesure: 'RECENSEMENT.1',
              ajoutes: ['API', 'Backend'],
              retires: ['Pentest', 'Frontend'],
            },
          ],
        },
      ]);

      expect(evenementsPublies(EvenementTagMesureAjoute)).toEqual([
        new EvenementTagMesureAjoute({
          idService: idServiceEnEcriture,
          idMesure: 'RECENSEMENT.1',
        }),
      ]);
      expect(evenementsPublies(EvenementTagMesureRetire)).toEqual([
        new EvenementTagMesureRetire({
          idService: idServiceEnEcriture,
          idMesure: 'RECENSEMENT.1',
        }),
      ]);
    });

    it("refuse sans rien modifier si l'utilisateur ne peut que lire l'un des services", async () => {
      const modification = unService().modifie(idUtilisateur, [
        {
          idService: idServiceEnEcriture,
          mesures: [
            { idMesure: 'RECENSEMENT.1', ajoutes: ['Backend'], retires: [] },
          ],
        },
        {
          idService: idServiceEnLecture,
          mesures: [
            { idMesure: 'RECENSEMENT.1', ajoutes: ['Backend'], retires: [] },
          ],
        },
      ]);

      await expect(modification).rejects.toBeInstanceOf(
        ErreurDroitsInsuffisantsPourModifierLesTags
      );
      expect(await tagsPersistesDe(idServiceEnEcriture)).toEqual([
        { idMesure: 'RECENSEMENT.1', tags: ['API', 'Pentest'] },
      ]);
    });
  });
});
