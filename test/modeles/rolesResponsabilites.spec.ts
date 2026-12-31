import InformationsService from '../../src/modeles/informationsService.js';
import Hebergement from '../../src/modeles/partiesPrenantes/hebergement.js';
import RolesResponsabilites from '../../src/modeles/rolesResponsabilites.js';
import { creeReferentielVide } from '../../src/referentiel.js';

describe("L'ensemble des rôles et responsabilités", () => {
  it('connaît ses constituants', () => {
    const rolesResponsabilites = new RolesResponsabilites({
      autoriteHomologation: 'Jean Dupont',
      delegueProtectionDonnees: 'Rémi Fassol',
      fonctionDelegueProtectionDonnees: 'DSI',
      fonctionAutoriteHomologation: 'Maire',
      piloteProjet: 'Sylvie Martin',
      fonctionPiloteProjet: 'Responsable métier',
      expertCybersecurite: 'Anna Dubreuil',
      fonctionExpertCybersecurite: 'RSSI',
      acteursHomologation: [{ role: 'DSI', nom: 'John', fonction: 'Maire' }],
      partiesPrenantes: [{ type: 'Hebergement', nom: 'hébergeur' }],
    });

    expect(rolesResponsabilites.autoriteHomologation).toEqual('Jean Dupont');
    expect(rolesResponsabilites.fonctionAutoriteHomologation).toEqual('Maire');
    expect(rolesResponsabilites.delegueProtectionDonnees).toEqual(
      'Rémi Fassol'
    );
    expect(rolesResponsabilites.fonctionDelegueProtectionDonnees).toEqual(
      'DSI'
    );
    expect(rolesResponsabilites.piloteProjet).toEqual('Sylvie Martin');
    expect(rolesResponsabilites.fonctionPiloteProjet).toEqual(
      'Responsable métier'
    );
    expect(rolesResponsabilites.expertCybersecurite).toEqual('Anna Dubreuil');
    expect(rolesResponsabilites.fonctionExpertCybersecurite).toEqual('RSSI');
    expect(rolesResponsabilites.acteursHomologation.item(0).role).toEqual(
      'DSI'
    );
    expect(rolesResponsabilites.acteursHomologation.item(0).nom).toEqual(
      'John'
    );
    expect(rolesResponsabilites.acteursHomologation.item(0).fonction).toEqual(
      'Maire'
    );
    expect(rolesResponsabilites.partiesPrenantes.items[0]).toBeInstanceOf(
      Hebergement
    );
    expect(rolesResponsabilites.partiesPrenantes.items[0].nom).toEqual(
      'hébergeur'
    );

    expect(rolesResponsabilites.toJSON()).toEqual({
      autoriteHomologation: 'Jean Dupont',
      fonctionAutoriteHomologation: 'Maire',
      delegueProtectionDonnees: 'Rémi Fassol',
      fonctionDelegueProtectionDonnees: 'DSI',
      piloteProjet: 'Sylvie Martin',
      fonctionPiloteProjet: 'Responsable métier',
      expertCybersecurite: 'Anna Dubreuil',
      fonctionExpertCybersecurite: 'RSSI',
      acteursHomologation: [{ role: 'DSI', nom: 'John', fonction: 'Maire' }],
      partiesPrenantes: [{ type: 'Hebergement', nom: 'hébergeur' }],
    });
  });

  it('transmet son référentiel à ses listes, plutôt que de leur en créer un chacune', () => {
    const referentiel = creeReferentielVide();

    const rolesResponsabilites = new RolesResponsabilites({}, referentiel);

    expect(rolesResponsabilites.acteursHomologation.referentiel).toBe(
      referentiel
    );
    expect(rolesResponsabilites.partiesPrenantes.referentiel).toBe(referentiel);
  });

  it('détermine le statut de saisie', () => {
    const rolesResponsabilites = new RolesResponsabilites();
    expect(rolesResponsabilites.statutSaisie()).toEqual(
      InformationsService.A_SAISIR
    );
  });
});
