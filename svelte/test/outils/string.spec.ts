import { describe, expect, it } from 'vitest';
import { echappePourRegExp } from '../../lib/outils/string';

describe('Les outils de chaîne de caractères', () => {
  describe("sur demande d'échappement pour une expression régulière", () => {
    it('échappe les caractères spéciaux des expressions régulières', () => {
      const chaineAvecCaracteresSpeciaux = '.*+?^${}()|[]\\';

      const echappee = echappePourRegExp(chaineAvecCaracteresSpeciaux);

      expect(echappee).toBe('\\.\\*\\+\\?\\^\\$\\{\\}\\(\\)\\|\\[\\]\\\\');
    });

    it('permet de rechercher littéralement une saisie contenant une parenthèse non appariée', () => {
      const expression = new RegExp(echappePourRegExp('sauvegarde)'), 'ig');

      expect('Faire une Sauvegarde) régulière'.match(expression)).toEqual([
        'Sauvegarde)',
      ]);
    });
  });
});
