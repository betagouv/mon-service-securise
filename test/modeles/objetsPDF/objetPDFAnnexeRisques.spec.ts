import Service from '../../../src/modeles/service.js';
import { creeReferentiel } from '../../../src/referentiel.js';
import { donneesReferentielDeTest } from '../../constructeurs/referentielDeTest.ts';
import VueAnnexePDFRisques from '../../../src/modeles/objetsPDF/objetPDFAnnexeRisques.js';
import { donneesServiceDeTest } from '../../constructeurs/serviceDeTest.js';

describe("L'objet PDF des descriptions des risques", () => {
  const referentiel = creeReferentiel(
    donneesReferentielDeTest({
      niveauxGravite: {
        grave: { description: 'Une description', position: 1 },
      },
      vraisemblancesRisques: {
        probable: { description: 'Une description', position: 1 },
      },
      niveauxRisques: {
        orange: { correspondances: [{ gravite: 0, vraisemblance: 0 }] },
        rouge: { correspondances: [{ gravite: 1, vraisemblance: 1 }] },
      },
      risques: {
        unRisque: {
          description: 'Une description',
          identifiantNumerique: 'R1',
        },
        unSecondRisque: {
          description: 'Une description',
          identifiantNumerique: 'R2',
        },
        unRisqueDesactive: {
          description: 'Une description',
          identifiantNumerique: 'R3',
        },
      },
    })
  );

  const service = new Service(
    donneesServiceDeTest({
      id: '123',
      idUtilisateur: '456',
      descriptionService: { nomService: 'Nom Service' },
      risquesGeneraux: [
        {
          id: 'unRisque',
          niveauGravite: 'grave',
          niveauVraisemblance: 'probable',
        },
        {
          id: 'unRisqueDesactive',
          niveauGravite: 'grave',
          niveauVraisemblance: 'probable',
          desactive: true,
        },
      ],
    }),
    referentiel
  );

  it('ajoute le nom du service', () => {
    const vueAnnexePDFRisques = new VueAnnexePDFRisques(service, referentiel);

    const donnees = vueAnnexePDFRisques.donnees();

    expect(donnees).toHaveProperty('nomService');
    expect(donnees.nomService).toEqual('Nom Service');
  });

  it("ajoute les risques par ordre d'identifiant numérique", () => {
    const vueAnnexePDFRisques = new VueAnnexePDFRisques(service, referentiel);

    const donnees = vueAnnexePDFRisques.donnees();

    expect(donnees).toHaveProperty('risques');
    expect(donnees.risques[0].identifiantNumerique).toBe('R1');
  });

  it("n'ajoute pas les risques désactivés", () => {
    const vueAnnexePDFRisques = new VueAnnexePDFRisques(service, referentiel);

    const donnees = vueAnnexePDFRisques.donnees();

    expect(donnees.risques.length).toBe(1);
  });

  it('ajoute le risque dans la case de la grille correspondant à sa gravité et sa vraisemblance', () => {
    const vueAnnexePDFRisques = new VueAnnexePDFRisques(service, referentiel);

    const donnees = vueAnnexePDFRisques.donnees();

    expect(donnees.grilleRisques[3][0]).toEqual(['R1']);
  });
});
