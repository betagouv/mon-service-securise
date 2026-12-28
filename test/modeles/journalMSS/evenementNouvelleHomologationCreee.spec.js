import expect from 'expect.js';
import EvenementNouvelleHomologationCreee from '../../../src/modeles/journalMSS/evenementNouvelleHomologationCreee.js';
import './constructeurEvenementCompletudeServiceModifiee.js';
import '../../../src/modeles/journalMSS/evenementCompletudeServiceModifiee.js';
import { ErreurDonneeManquante } from '../../../src/modeles/journalMSS/erreurs.js';

describe('Un événement de nouvelle homologation', () => {
  const hacheEnMajuscules = { hacheSha256: (valeur) => valeur?.toUpperCase() };

  it("chiffre l'identifiant du service qui lui est donné", () => {
    const evenement = new EvenementNouvelleHomologationCreee(
      {
        idService: 'abc',
        dateHomologation: '2023-03-30',
        dureeHomologationMois: 24,
      },
      { adaptateurChiffrement: hacheEnMajuscules }
    );

    expect(evenement.donnees.idService).to.be('ABC');
  });

  it("chiffre l'identifiant de l'utilisateur à l'origine de l'homologation", () => {
    const evenement = new EvenementNouvelleHomologationCreee(
      {
        idService: 'abc',
        idUtilisateur: 'def',
        dateHomologation: '2023-03-30',
        dureeHomologationMois: 24,
      },
      { adaptateurChiffrement: hacheEnMajuscules }
    );

    expect(evenement.donnees.idUtilisateur).to.be('DEF');
  });

  it('sait se convertir en JSON', () => {
    const evenement = new EvenementNouvelleHomologationCreee(
      {
        idService: 'abc',
        dateHomologation: '25/03/2023',
        dureeHomologationMois: 24,
      },
      { date: '27/03/2023', adaptateurChiffrement: hacheEnMajuscules }
    );

    expect(evenement.toJSON()).to.eql({
      type: 'NOUVELLE_HOMOLOGATION_CREEE',
      donnees: {
        idService: 'ABC',
        dateHomologation: '25/03/2023',
        dureeHomologationMois: 24,
      },
      date: '27/03/2023',
    });
  });

  it("exige que l'identifiant du service soit renseigné", () => {
    expect(() => new EvenementNouvelleHomologationCreee({})).to.throwError(
      (e) => {
        expect(e).to.be.an(ErreurDonneeManquante);
      }
    );
  });

  it("exige que la date d'homologation soit renseignée", () => {
    expect(
      () => new EvenementNouvelleHomologationCreee({ idService: 'abc' })
    ).to.throwError((e) => {
      expect(e).to.be.an(ErreurDonneeManquante);
    });
  });

  it("exige que la durée d'homologation soit renseignée si l'homologation n'est pas refusée", () => {
    expect(
      () =>
        new EvenementNouvelleHomologationCreee({
          idService: 'abc',
          dateHomologation: '2023-03-30',
        })
    ).to.throwError((e) => {
      expect(e).to.be.an(ErreurDonneeManquante);
    });
  });

  it("accepte l'absence de durée d'homologation si l'homologation est refusée", () => {
    expect(
      () =>
        new EvenementNouvelleHomologationCreee({
          idService: 'abc',
          dateHomologation: '2023-03-30',
          refusee: true,
        })
    ).not.to.throwError();
  });

  it('peut avoir un attribut "importé"', () => {
    const evenement = new EvenementNouvelleHomologationCreee(
      {
        idService: 'abc',
        dateHomologation: '25/03/2023',
        dureeHomologationMois: 24,
        importe: true,
      },
      { date: '27/03/2023', adaptateurChiffrement: hacheEnMajuscules }
    );

    expect(evenement.toJSON().donnees.importe).to.be(true);
  });
});
