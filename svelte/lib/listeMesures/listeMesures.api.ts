import type { StatutMesure } from '../modeles/modeleMesure';
import type { VersionService } from '../../../src/modeles/versionService';
import type { ModificationsTagsDuService } from './tags/modificationsDeLaSelection';

export const enregistreModificationMesureGeneraleSurServicesMultiples = async ({
  idMesure,
  idsServices,
  statut,
  modalites,
  version,
}: {
  idMesure: string;
  idsServices: string[];
  statut: StatutMesure | '';
  modalites: string | null;
  version: VersionService;
}) => {
  await axios.put(`/api/services/mesuresGenerales/${idMesure}`, {
    idsServices,
    statut,
    modalites,
    version,
  });
};

export const enregistreModificationMesuresSpecifiquesSurServicesMultiples =
  async ({
    idModele,
    idsServices,
    statut,
    modalites,
  }: {
    idModele: string;
    idsServices: string[];
    statut: StatutMesure | '';
    modalites: string | null;
  }) => {
    await axios.put(`/api/services/mesuresSpecifiques/${idModele}`, {
      idsServices,
      statut,
      modalites,
    });
  };

export const ajouteModeleMesureSpecifique = async ({
  description,
  descriptionLongue,
  categorie,
}: {
  description: string;
  descriptionLongue: string;
  categorie: string;
}): Promise<string> => {
  const reponse = await axios.post(`/api/modeles/mesureSpecifique`, {
    description,
    descriptionLongue,
    categorie,
  });
  return reponse.data?.id;
};

export const supprimeCompletementModeleMesureSpecifique = async (
  idModele: string
) => {
  await axios.delete(`/api/modeles/mesureSpecifique/${idModele}`);
};

export const supprimeModeleMesureSpecifiqueEtDetacheMesureAssociees = async (
  idModele: string
) => {
  await axios.delete(
    `/api/modeles/mesureSpecifique/${idModele}?detacheMesures=true`
  );
};

export const supprimeMesuresSpecifiquesDesServices = async (
  idModele: string,
  idsServices: string[]
) =>
  await axios.delete(`/api/modeles/mesureSpecifique/${idModele}/services`, {
    data: {
      idsServices,
    },
  });

export const sauvegardeModeleMesureSpecifique = async ({
  id,
  description,
  descriptionLongue,
  categorie,
}: {
  id: string;
  description: string;
  descriptionLongue: string;
  categorie: string;
}) => {
  await axios.put(`/api/modeles/mesureSpecifique/${id}`, {
    description,
    descriptionLongue,
    categorie,
  });
};

export const associeServicesModeleMesureSpecifique = async (
  idMesure: string,
  idsServicesAAssocier: string[]
) => {
  await axios.put(`/api/modeles/mesureSpecifique/${idMesure}/services`, {
    idsServicesAAssocier,
  });
};

export const lisTagsUtilisateur = async () => {
  const reponse = await axios.get<string[]>('/api/utilisateur/tags-mesures');
  return reponse.data;
};

export const appliqueTagsDesServices = async (
  services: ModificationsTagsDuService[]
) => {
  await axios.patch('/api/services/tags-mesures', { services });
};
