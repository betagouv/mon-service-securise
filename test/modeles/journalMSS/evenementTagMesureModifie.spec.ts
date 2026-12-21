import { unUUID } from '../../constructeurs/UUID.ts';
import EvenementTagMesureModifie, {
  DonneesEvenementTagMesureModifie,
} from '../../../src/modeles/journalMSS/evenementTagMesureModifie.ts';
import { ErreurDonneeManquante } from '../../../src/modeles/journalMSS/erreurs.js';

describe('Un événement de tag de mesure modifié', () => {
  const hacheEnMajuscules = {
    hacheSha256: (valeur: string) => valeur?.toUpperCase(),
  };

  const unAjout = (): DonneesEvenementTagMesureModifie => ({
    idService: unUUID('s'),
    idMesure: 'recensement.1',
    action: 'ajout',
  });

  it("hache l'identifiant du service qui lui est donné", () => {
    const evenement = new EvenementTagMesureModifie(unAjout(), {
      adaptateurChiffrement: hacheEnMajuscules,
    });

    expect(evenement.donnees.idService).toBe(unUUID('S'));
  });

  it("hache l'identifiant de la mesure qui lui est donné", () => {
    const evenement = new EvenementTagMesureModifie(unAjout(), {
      adaptateurChiffrement: hacheEnMajuscules,
    });

    expect(evenement.donnees.idMesure).toBe('RECENSEMENT.1');
  });

  it('sait se convertir en JSON', () => {
    const evenement = new EvenementTagMesureModifie(
      { ...unAjout(), action: 'retrait' },
      { date: '27/03/2023', adaptateurChiffrement: hacheEnMajuscules }
    );

    expect(evenement.toJSON()).toEqual({
      date: '27/03/2023',
      donnees: {
        idService: unUUID('S'),
        idMesure: 'RECENSEMENT.1',
        action: 'retrait',
      },
      type: 'TAG_MESURE_MODIFIE',
    });
  });

  it.each(['idService', 'idMesure', 'action'])(
    'exige que `%s` soit renseigné',
    (propriete) => {
      expect(
        () =>
          new EvenementTagMesureModifie({
            ...unAjout(),
            [propriete]: undefined,
          })
      ).toThrow(ErreurDonneeManquante);
    }
  );
});
