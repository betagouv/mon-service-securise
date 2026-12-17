import { describe, expect, it } from 'vitest';
import { filtreDonnees } from '../../lib/ui/filtrageDesDonnees';

describe('Le filtrage des données', () => {
  const donnees = [
    {
      id: '1',
      description: 'Chiffrer les données',
      categorie: 'protection',
      tags: ['API'],
    },
    {
      id: '2',
      description: 'Sauvegarder',
      categorie: 'resilience',
      tags: ['Pentest', 'API'],
    },
    {
      id: '3',
      description: 'Former les agents',
      categorie: 'gouvernance',
      tags: [],
    },
  ];

  const idsDe = (resultat: typeof donnees) => resultat.map(({ id }) => id);

  it('renvoie toutes les données sans recherche ni filtre', () => {
    expect(idsDe(filtreDonnees(donnees, {}))).toEqual(['1', '2', '3']);
  });

  describe('par recherche textuelle', () => {
    it('garde les données dont un des champs contient la recherche, sans tenir compte de la casse', () => {
      const resultat = filtreDonnees(donnees, {
        recherche: 'DONNÉES',
        champsRecherche: ['description'],
      });

      expect(idsDe(resultat)).toEqual(['1']);
    });

    it('ignore les champs absents', () => {
      const resultat = filtreDonnees(donnees, {
        recherche: 'agents',
        champsRecherche: ['inconnu', 'description'],
      });

      expect(idsDe(resultat)).toEqual(['3']);
    });
  });

  describe('par filtres', () => {
    it('garde les données dont la valeur fait partie des valeurs filtrées', () => {
      const resultat = filtreDonnees(donnees, {
        filtrage: { categorie: ['protection', 'gouvernance'] },
      });

      expect(idsDe(resultat)).toEqual(['1', '3']);
    });

    it("garde les données dont une des valeurs d'une liste fait partie des valeurs filtrées", () => {
      const resultat = filtreDonnees(donnees, {
        filtrage: { tags: ['Pentest'] },
      });

      expect(idsDe(resultat)).toEqual(['2']);
    });

    it('ignore un filtre sans valeur', () => {
      const resultat = filtreDonnees(donnees, { filtrage: { categorie: [] } });

      expect(idsDe(resultat)).toEqual(['1', '2', '3']);
    });

    it('cumule les filtres', () => {
      const resultat = filtreDonnees(donnees, {
        filtrage: { tags: ['API'], categorie: ['resilience'] },
      });

      expect(idsDe(resultat)).toEqual(['2']);
    });

    it('utilise le prédicat fourni pour un filtre qui en a un', () => {
      const resultat = filtreDonnees(donnees, {
        filtrage: { tags: ['plusieurs'] },
        predicats: {
          tags: (_valeurs: string[], tags: unknown) =>
            (tags as string[]).length > 1,
        },
      });

      expect(idsDe(resultat)).toEqual(['2']);
    });
  });
});
