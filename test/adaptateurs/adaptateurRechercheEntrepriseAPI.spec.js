import { vi } from 'vitest';
import expect from 'expect.js';
import {
  fabriqueAxiosAdaptateur,
  rechercheOrganisations,
  recupereDetailsOrganisation,
} from '../../src/adaptateurs/adaptateurRechercheEntrepriseAPI.js';

describe("L'adaptateur recherche entreprise qui utilise l'API Recherche Entreprise", () => {
  describe("sur demande du nom de l'établissement ou de l'entreprise", () => {
    it('retourne les informations du siège si la recherche est textuelle', async () => {
      const reponseAPI = {
        nom_complet: 'NOM SIEGE',
        siege: { departement: 'DEPARTEMENT SIEGE', siret: 'SIRET SIEGE' },
        matching_etablissements: [{ siret: 'SIRET ETABLISSEMENT' }],
      };
      const fauxAxios = {
        get: async () => ({ data: { results: [reponseAPI] } }),
      };

      const resultat = await rechercheOrganisations(
        'un texte',
        '75',
        fauxAxios
      );

      expect(resultat[0].nom).to.eql('NOM SIEGE');
      expect(resultat[0].siret).to.eql('SIRET SIEGE');
      expect(resultat[0].departement).to.eql('DEPARTEMENT SIEGE');
    });

    it('retourne les informations du siège si la recherche est textuelle avec des chiffres au début', async () => {
      const reponseAPI = {
        nom_complet: 'NOM SIEGE',
        siege: { departement: 'DEPARTEMENT SIEGE', siret: 'SIRET SIEGE' },
        matching_etablissements: [{ siret: 'SIRET ETABLISSEMENT' }],
      };
      const fauxAxios = {
        get: async () => ({ data: { results: [reponseAPI] } }),
      };

      const resultat = await rechercheOrganisations(
        '12345 un texte',
        '75',
        fauxAxios
      );

      expect(resultat[0].nom).to.eql('NOM SIEGE');
      expect(resultat[0].siret).to.eql('SIRET SIEGE');
      expect(resultat[0].departement).to.eql('DEPARTEMENT SIEGE');
    });

    describe('si on recherche par siret', () => {
      it("retourne le nom de l'enseigne et les infos de l'établissement non siège si l'enseigne est renseignée : c'est le cas des CNRS où on veut les noms des laboratoires", async () => {
        const reponseAPI = {
          nom_complet: 'NOM SIEGE',
          siege: { departement: 'DEPARTEMENT SIEGE', siret: 'SIRET SIEGE' },
          matching_etablissements: [
            {
              commune: '75107',
              siret: 'SIRET ETABLISSEMENT',
              liste_enseignes: ['ENSEIGNE'],
            },
          ],
        };
        const fauxAxios = {
          get: async () => ({ data: { results: [reponseAPI] } }),
        };

        const resultat = await rechercheOrganisations(
          '13000766900019',
          '75',
          fauxAxios
        );

        expect(resultat[0].nom).to.eql('ENSEIGNE');
        expect(resultat[0].siret).to.eql('SIRET ETABLISSEMENT');
        expect(resultat[0].departement).to.eql('75');
      });

      it("parvient à extraire le département dans le cas d'un DROM COM", async () => {
        const reponseAPI = {
          nom_complet: 'NOM SIEGE',
          siege: { departement: 'DEPARTEMENT SIEGE', siret: 'SIRET SIEGE' },
          matching_etablissements: [
            {
              commune: '97121',
              siret: 'SIRET ETABLISSEMENT',
              liste_enseignes: ['ENSEIGNE'],
            },
          ],
        };
        const fauxAxios = {
          get: async () => ({ data: { results: [reponseAPI] } }),
        };

        const resultat = await rechercheOrganisations(
          '13000766900019',
          '75',
          fauxAxios
        );

        expect(resultat[0].nom).to.eql('ENSEIGNE');
        expect(resultat[0].siret).to.eql('SIRET ETABLISSEMENT');
        expect(resultat[0].departement).to.eql('971');
      });

      it("retourne le nom de l'entreprise si aucune enseigne n'est renseignée : c'est le cas classique", async () => {
        const reponseAPI = {
          nom_complet: 'NOM SIEGE',
          siege: { departement: 'DEPARTEMENT SIEGE', siret: 'SIRET SIEGE' },
          matching_etablissements: [
            {
              commune: '75107',
              siret: 'SIRET ETABLISSEMENT',
              liste_enseignes: null,
            },
          ],
        };
        const fauxAxios = {
          get: async () => ({ data: { results: [reponseAPI] } }),
        };

        const resultat = await rechercheOrganisations(
          '13000766900019',
          '75',
          fauxAxios
        );

        expect(resultat[0].nom).to.eql('NOM SIEGE');
        expect(resultat[0].siret).to.eql('SIRET ETABLISSEMENT');
        expect(resultat[0].departement).to.eql('75');
      });

      it("retourne le nom complet de la commune même si une enseigne est renseignée : c'est le cas des mairies où l'enseigne vaut « MAIRIE » et ce n'est pas assez précis", async () => {
        const reponseAPI = {
          nom_complet: 'COMMUNE DE BLANQUEFORT',
          nature_juridique: '7210',
          siege: { departement: '33', siret: '21330056900018' },
          matching_etablissements: [
            {
              commune: '33056',
              siret: '21330056900018',
              liste_enseignes: ['MAIRIE'],
            },
          ],
        };
        const fauxAxios = {
          get: async () => ({ data: { results: [reponseAPI] } }),
        };

        const resultat = await rechercheOrganisations(
          '21330056900018',
          '33',
          fauxAxios
        );

        expect(resultat[0].nom).to.eql('COMMUNE DE BLANQUEFORT');
        expect(resultat[0].siret).to.eql('21330056900018');
        expect(resultat[0].departement).to.eql('33');
      });

      it("parvient à extraire le siret dans le cas d'une recherche avec espace", async () => {
        const reponseAPI = {
          nom_complet: 'NOM SIEGE',
          siege: { departement: 'DEPARTEMENT SIEGE', siret: 'SIRET SIEGE' },
          matching_etablissements: [
            {
              commune: '75107',
              siret: 'SIRET ETABLISSEMENT',
              liste_enseignes: null,
            },
          ],
        };
        const fauxAxios = {
          get: async () => ({ data: { results: [reponseAPI] } }),
        };

        const resultat = await rechercheOrganisations(
          '1300 07669 00019',
          '75',
          fauxAxios
        );

        expect(resultat[0].nom).to.eql('NOM SIEGE');
        expect(resultat[0].siret).to.eql('SIRET ETABLISSEMENT');
        expect(resultat[0].departement).to.eql('75');
      });
    });

    describe("si l'API ne répond pas", () => {
      const fauxAxios = {
        get: async () => {
          throw new Error('API indisponible');
        },
      };

      it('retourne le siret demandé', async () => {
        const resultat = await rechercheOrganisations(
          '13000766900019',
          '75',
          fauxAxios
        );

        expect(resultat.length).to.be(1);
        expect(resultat[0].nom).to.be(undefined);
        expect(resultat[0].siret).to.eql('13000766900019');
        expect(resultat[0].departement).to.be(undefined);
      });

      it("ne retourne rien si le terme n'est pas un SIRET complet", async () => {
        const resultat = await rechercheOrganisations('1234', '75', fauxAxios);

        expect(resultat.length).to.be(0);
      });
    });

    it("retourne les informations du siège s'il n'y a pas de matching établissement", async () => {
      const reponseAPI = {
        nom_complet: 'NOM SIEGE',
        siege: {
          departement: 'DEPARTEMENT SIEGE',
          siret: 'SIRET SIEGE',
        },
        matching_etablissements: [],
      };
      const fauxAxios = {
        get: async () => ({ data: { results: [reponseAPI] } }),
      };

      const resultat = await rechercheOrganisations(
        '1300 07669 00019',
        '75',
        fauxAxios
      );

      expect(resultat[0].nom).to.eql('NOM SIEGE');
      expect(resultat[0].siret).to.eql('SIRET SIEGE');
      expect(resultat[0].departement).to.eql('DEPARTEMENT SIEGE');
    });
  });

  describe("sur demande de détails d'une organisation", () => {
    it("utilise les données pertinentes de l'enseigne", async () => {
      const reponseAPI = {
        nature_juridique: 'NATURE_JURIDIQUE',
        categorie_entreprise: 'CATEGORIE ENTREPRISE',
        finances: {
          2021: {
            ca: 'CA 2021',
            resultat_net: 'RESULTAT 2021',
          },
        },
        section_activite_principale: 'SECTION ACTIVITE PRINCIPALE',
        complements: {
          collectivite_territoriale: 'COLLECTIVITE TERRITORIALE',
          est_association: 'EST ASSOCIATION',
          identifiant_association: 'IDENTIFIANT ASSOCIATION',
          est_administration: 'EST ADMINISTRATION',
        },
        matching_etablissements: [
          {
            tranche_effectif_salarie: 'TRANCHE SIEGE',
            commune: '75000',
            region: '22',
          },
        ],
      };
      const fauxAxios = {
        get: async () => ({ data: { results: [reponseAPI] } }),
      };

      const resultat = await recupereDetailsOrganisation(
        '123456789',
        fauxAxios
      );

      expect(resultat).to.eql({
        categorieEntreprise: 'CATEGORIE ENTREPRISE',
        complements: {
          collectiviteTerritoriale: 'COLLECTIVITE TERRITORIALE',
          estAdministration: 'EST ADMINISTRATION',
          estAssociation: 'EST ASSOCIATION',
          identifiantAssociation: 'IDENTIFIANT ASSOCIATION',
        },
        departement: '75',
        finances: {
          2021: {
            ca: 'CA 2021',
            resultatNet: 'RESULTAT 2021',
          },
        },
        natureJuridique: 'NATURE_JURIDIQUE',
        region: '22',
        sectionActivitePrincipale: 'SECTION ACTIVITE PRINCIPALE',
        trancheEffectifSalarie: 'TRANCHE SIEGE',
      });
    });
  });

  describe("concernant l'instance axios utilisée pour appeler l'API", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('espace les requêtes de 143 ms pour respecter 7 appels par seconde', async () => {
      const instance = fabriqueAxiosAdaptateur();
      const instantsDesAppels = [];
      instance.defaults.adapter = async (config) => {
        instantsDesAppels.push(Date.now());
        return { data: {}, status: 200, statusText: 'OK', headers: {}, config };
      };

      const requetes = [1, 2, 3].map(() => instance.get('/search'));
      await vi.runAllTimersAsync();
      await Promise.all(requetes);

      const ecarts = instantsDesAppels
        .slice(1)
        .map((instant, i) => instant - instantsDesAppels[i]);
      expect(ecarts).to.eql([143, 143]);
    });
  });
});
