import { EchecAutorisation, EchecEnvoiMessage } from '../../erreurs.js';
import { fabriqueServiceTracking } from '../../tracking/serviceTracking.js';
import { Autorisation } from './autorisation.js';
import EvenementInvitationUtilisateurEnvoyee from '../../bus/evenementInvitationUtilisateurEnvoyee.js';
import { EvenementContributeurAjoute } from '../../bus/evenementContributeurAjoute.js';

const ajoutContributeurSurServices = ({
  depotDonnees,
  adaptateurMail,
  adaptateurTracking,
  busEvenements,
}) => {
  const verifiePermission = async (idUtilisateur, services) => {
    const verifieLeService = async (service) => {
      const a = await depotDonnees.autorisationPour(idUtilisateur, service.id);
      if (!a.peutGererContributeurs()) throw new EchecAutorisation();
    };

    await Promise.all(services.map(verifieLeService));
  };

  const lesServicesSansAutorisationExistante = async (
    idUtilisateur,
    services
  ) => {
    const autorisationExistePourLeService = async (s) =>
      depotDonnees.autorisationExiste(idUtilisateur, s.id);

    const autorisations = await Promise.all(
      services.map(async (s) => ({
        service: s,
        autorisationExiste: await autorisationExistePourLeService(s),
      }))
    );

    return autorisations
      .filter(({ autorisationExiste }) => autorisationExiste === false)
      .map(({ service }) => service);
  };

  const creeUtilisateur = async (email) => {
    await adaptateurMail.creeContact(email, '', '', '', true, true);
    const utilisateur = await depotDonnees.nouvelUtilisateur({
      email,
      infolettreAcceptee: false,
    });
    return utilisateur;
  };

  const supprimeUtilisateur = async (contributeur) => {
    await depotDonnees.supprimeUtilisateur(contributeur.id);
  };

  const envoieEmailNouvelleContribution = async (
    contributeur,
    emetteur,
    services
  ) => {
    await adaptateurMail.envoieMessageInvitationContribution(
      contributeur.email,
      emetteur.prenomNom(),
      services.length
    );
  };

  const envoieEmailInvitation = async (contributeur, emetteur, services) => {
    try {
      await adaptateurMail.envoieMessageInvitationInscription(
        contributeur.email,
        emetteur.prenomNom(),
        services.length
      );
    } catch {
      throw new EchecEnvoiMessage();
    }
  };

  const envoieTracking = async (emetteur) => {
    const nombreMoyenContributeurs =
      await fabriqueServiceTracking().nombreMoyenContributeursPourUtilisateur(
        depotDonnees,
        emetteur.id
      );
    await adaptateurTracking.envoieTrackingInvitationContributeur(
      emetteur.email,
      { nombreMoyenContributeurs }
    );
  };

  const recupereParEmail = async (emailContributeur) =>
    depotDonnees.utilisateurAvecEmail(emailContributeur);

  const ajouteContributeur = async (
    contributeur,
    services,
    droits,
    emetteur
  ) => {
    const ajouteAuService = async (s) => {
      await depotDonnees.ajouteContributeurAuService(
        droits.estProprietaire
          ? Autorisation.NouvelleAutorisationProprietaire({
              idUtilisateur: contributeur.id,
              idService: s.id,
            })
          : Autorisation.NouvelleAutorisationContributeur({
              idUtilisateur: contributeur.id,
              idService: s.id,
              droits,
            }),
        emetteur.id
      );
    };

    await Promise.all(services.map(ajouteAuService));
  };

  const ajouteUtilisateurExistantEnContributeur = async (
    utilisateurExistant,
    cibles,
    droits,
    emetteur
  ) => {
    await ajouteContributeur(utilisateurExistant, cibles, droits, emetteur);
    await envoieEmailNouvelleContribution(
      utilisateurExistant,
      emetteur,
      cibles
    );
  };

  const publieEvenementInvitationEnvoyee = async (
    nouvelUtilisateur,
    emetteur
  ) => {
    await busEvenements.publie(
      new EvenementInvitationUtilisateurEnvoyee({
        idUtilisateurDestinataire: nouvelUtilisateur.id,
        idUtilisateurEmetteur: emetteur.id,
      })
    );
  };

  const inviteNouveauContributeur = async (
    emailNouvelInvite,
    cibles,
    droits,
    emetteur
  ) => {
    const nouvelUtilisateur = await creeUtilisateur(emailNouvelInvite);
    try {
      await envoieEmailInvitation(nouvelUtilisateur, emetteur, cibles);
      await publieEvenementInvitationEnvoyee(nouvelUtilisateur, emetteur);
      await ajouteContributeur(nouvelUtilisateur, cibles, droits, emetteur);
      return nouvelUtilisateur;
    } catch (e) {
      if (e instanceof EchecEnvoiMessage) {
        await supprimeUtilisateur(nouvelUtilisateur);
      }
      throw e;
    }
  };

  const publieEvenementContributeurAjoute = async (
    emetteur,
    utilisateur,
    services
  ) => {
    await busEvenements.publie(
      new EvenementContributeurAjoute({
        acteur: emetteur,
        destinataire: utilisateur,
        services,
      })
    );
  };

  return {
    executer: async (emailContributeur, services, droits, emetteur) => {
      await verifiePermission(emetteur.id, services);
      let utilisateur = await recupereParEmail(emailContributeur);

      const cibles = await lesServicesSansAutorisationExistante(
        utilisateur?.id,
        services
      );

      const rienAFaire = cibles.length === 0;
      if (rienAFaire) return;

      const dejaInscrit = !!utilisateur;
      if (dejaInscrit)
        await ajouteUtilisateurExistantEnContributeur(
          utilisateur,
          cibles,
          droits,
          emetteur
        );
      else
        utilisateur = await inviteNouveauContributeur(
          emailContributeur,
          cibles,
          droits,
          emetteur
        );
      await envoieTracking(emetteur);
      await publieEvenementContributeurAjoute(emetteur, utilisateur, cibles);
    },
  };
};

export { ajoutContributeurSurServices };
