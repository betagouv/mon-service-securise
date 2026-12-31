import Service from '../../modeles/service.js';
import { Autorisation } from '../../modeles/autorisations/autorisation.js';
import { ReponseContributeursApiPublique } from '../schemas/contributeurs.schema.js';

export const serialiseContributeursPourAPIPublique = (
  service: Service,
  autorisation: Autorisation
): ReponseContributeursApiPublique => ({
  donnees: service.contributeurs.map((contributeur) => ({
    id: contributeur.idUtilisateur,
    prenomNom: contributeur.aUnNomRenseigne() ? contributeur.prenomNom() : null,
    ...(!!autorisation.peutGererContributeurs() && {
      email: contributeur.email(),
    }),
    poste: contributeur.posteDetaille() || null,
    estProprietaire: !!contributeur.estProprietaire,
    estAdmin: !!contributeur.estAdmin,
  })),
});
