import lisDonneesPartagees from '../modules/donneesPartagees.mjs';

$(() => {
  const idService = $('#pages-service').data('id-service');
  const referentiel = lisDonneesPartagees('referentiel');
  const etapeActive = lisDonneesPartagees('etape-active');
  const preferencesUtilisateur = lisDonneesPartagees('preferences-utilisateur');
  const suggestionsService = lisDonneesPartagees('suggestions-service');
  const nonce = lisDonneesPartagees('nonce-commentaires');

  const autorisationsService = lisDonneesPartagees('autorisations-service');
  const { avecEvolutionService } = lisDonneesPartagees('feature-flags');
  document.body.dispatchEvent(
    new CustomEvent('svelte-recharge-pages-service', {
      detail: {
        idService,
        referentiel,
        etapeActive,
        modeVisiteGuidee: false,
        preferencesUtilisateur,
        suggestionsService,
        nonce,
        peutHomologuer: autorisationsService.peutHomologuer,
        visible: {
          rolesResponsabilites: !autorisationsService.CONTACTS.estMasque,
          risques: !autorisationsService.RISQUES.estMasque,
          descriptionService: !autorisationsService.DECRIRE.estMasque,
          mesures: !autorisationsService.SECURISER.estMasque,
          evolution:
            avecEvolutionService && autorisationsService.peutVoirEvolution,
          indiceCyber: !autorisationsService.SECURISER.estMasque,
          dossiers: !autorisationsService.HOMOLOGUER.estMasque,
          homologation: !autorisationsService.HOMOLOGUER.estMasque,
        },
        estLectureSeule: {
          rolesResponsabilites: autorisationsService.CONTACTS.estLectureSeule,
          risques: autorisationsService.RISQUES.estLectureSeule,
          descriptionService: autorisationsService.DECRIRE.estLectureSeule,
          mesures: autorisationsService.SECURISER.estLectureSeule,
          evolution: true,
          indiceCyber: autorisationsService.SECURISER.estLectureSeule,
          dossiers: autorisationsService.HOMOLOGUER.estLectureSeule,
          homologation: autorisationsService.HOMOLOGUER.estLectureSeule,
        },
      },
    })
  );
});
