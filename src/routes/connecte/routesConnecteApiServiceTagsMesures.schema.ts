import { z } from 'zod';

const sansDoublons = (tags: string[]) => [...new Set(tags)];

export const idsMesuresUniques = (mesures: { idMesure: string }[]) =>
  new Set(mesures.map((m) => m.idMesure)).size === mesures.length;

export const schemaTags = () =>
  z.array(z.string().trim().nonempty().max(50)).transform(sansDoublons);

export const schemaPutTagsMesures = () => ({
  mesures: z
    .array(
      z.strictObject({
        idMesure: z.string().nonempty(),
        tags: schemaTags(),
      })
    )
    .min(1)
    .max(200)
    .refine(idsMesuresUniques),
});
