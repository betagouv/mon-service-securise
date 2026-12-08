import fabriqueAdaptateurPersistance from '../adaptateurs/fabriqueAdaptateurPersistance.js';

const creeDepot = (config = {}) => {
  const {
    adaptateurPersistance = fabriqueAdaptateurPersistance(process.env.NODE_ENV),
    depotServices,
  } = config;

  const marqueNouveauteLue = async (idUtilisateur, idNouveaute) =>
    adaptateurPersistance.marqueNouveauteLue(idUtilisateur, idNouveaute);

  const marqueNouveauteSupprimee = async (idUtilisateur, idNouveaute) =>
    adaptateurPersistance.marqueNouveauteSupprimee(idUtilisateur, idNouveaute);

  const nouveautesPourUtilisateur = async (idUtilisateur) =>
    adaptateurPersistance.nouveautesPourUtilisateur(idUtilisateur);

  const tachesDesServices = async (idUtilisateur) => {
    const taches =
      await adaptateurPersistance.tachesDeServicePour(idUtilisateur);

    const idsServicesConcernes = [...new Set(taches.map((t) => t.idService))];
    const servicesUtilisateur = await depotServices.servicesParmi(
      idUtilisateur,
      idsServicesConcernes
    );

    return taches.map((t) => {
      const service = servicesUtilisateur.find((s) => s.id === t.idService);
      return { ...t, service };
    });
  };

  const marqueTacheDeServiceLue = async (idTache) => {
    await adaptateurPersistance.marqueTacheDeServiceLue(idTache);
  };

  return {
    marqueNouveauteLue,
    marqueNouveauteSupprimee,
    marqueTacheDeServiceLue,
    nouveautesPourUtilisateur,
    tachesDesServices,
  };
};

export { creeDepot };
