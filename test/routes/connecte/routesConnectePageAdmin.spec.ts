import testeurMSS from '../testeurMSS.js';
import { unUtilisateur } from '../../constructeurs/constructeurUtilisateur.js';

describe("Le serveur MSS des pages d'admin", () => {
  const testeur = testeurMSS();

  beforeEach(() => testeur.initialise());

  ['/admin/entites', '/admin/utilisateurs', '/admin/statistiques'].forEach(
    (route) => {
      describe(`quand GET sur ${route}`, () => {
        beforeEach(() => {
          const utilisateur = unUtilisateur().construis();
          testeur.depotDonnees().utilisateur = async () => utilisateur;
          testeur.depotDonnees().estAdmin = async () => true;
        });

        it("vérifie que l'utilisateur a accepté les CGU", async () => {
          await testeur
            .middleware()
            .verifieRequeteExigeAcceptationCGU(testeur.app(), `${route}`);
        });

        it('sert le contenu HTML de la page', async () => {
          const reponse = await testeur.get(`${route}`);

          expect(reponse.status).toBe(200);
          expect(reponse.headers['content-type']).toContain('text/html');
        });

        it("jette une erreur 404 si l'utilisateur n'est pas admin", async () => {
          testeur.depotDonnees().estAdmin = async () => false;

          const reponse = await testeur.get(`${route}`);

          expect(reponse.status).toBe(404);
        });
      });
    }
  );
});
