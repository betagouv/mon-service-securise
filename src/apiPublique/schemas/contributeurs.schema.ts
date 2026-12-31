import { z } from 'zod';

export const schemaContributeur = z
  .object({
    id: z.uuid().meta({ description: 'Identifiant du contributeur.' }),
    prenomNom: z.string().nullable().meta({
      description: 'Prénom et nom du contributeur, `null` si non renseignés.',
      example: 'Jean Valjean',
    }),
    email: z.email().optional().meta({
      description:
        "Adresse email du contributeur, présente uniquement si la clé d'API appartient à un propriétaire du service.",
      example: 'jean.valjean@example.com',
    }),
    poste: z.string().nullable().meta({
      description: 'Poste du contributeur, `null` si non renseigné.',
      example: 'RSSI',
    }),
    estProprietaire: z.boolean().meta({
      description: 'Indique si le contributeur est propriétaire du service.',
    }),
    estAdmin: z.boolean().meta({
      description:
        "Indique si le contributeur accède au service en tant qu'administrateur de son organisation.",
    }),
  })
  .meta({ id: 'Contributeur' });

export const schemaReponseContributeurs = z
  .object({ donnees: z.array(schemaContributeur) })
  .meta({ id: 'ReponseContributeurs' });

export type ReponseContributeursApiPublique = z.infer<
  typeof schemaReponseContributeurs
>;
