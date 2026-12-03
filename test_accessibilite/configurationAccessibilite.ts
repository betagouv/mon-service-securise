import { join } from 'node:path';
import type { ConfigurationAccessibilite } from '@lab-anssi/lib/accessibilite';

export const configurationAccessibilite: ConfigurationAccessibilite = {
  nomProduit: 'MonServiceSécurisé',
  dossierRapport: join(import.meta.dirname, 'rapport'),
  dossierCaptures: join(import.meta.dirname, 'screenshots'),
  exclusions: ['lab-anssi-centre-aide', 'dsfr-header', '#conteneur-toasts'],
};
