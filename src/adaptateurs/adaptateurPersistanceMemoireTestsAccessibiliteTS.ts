import { AdaptateurPersistanceMemoireTS } from './adaptateurPersistanceMemoireTS.js';
import { AdminOrganisations } from '../modeles/gestionOrganisations/adminOrganisations.js';
import { donneesTestsAccessibilite } from '../../test_accessibilite/donneesTestAccessibilite.js';

export const nouvelAdaptateur = () => {
  const { utilisateurAdmin, entite } = donneesTestsAccessibilite;

  const persistance = new AdaptateurPersistanceMemoireTS();

  persistance.sauvegardeAdminOrganisations(
    AdminOrganisations.hydrate({
      idUtilisateur: utilisateurAdmin.id,
      entitesAdministrees: [entite],
    }).donnees()
  );

  return persistance;
};
