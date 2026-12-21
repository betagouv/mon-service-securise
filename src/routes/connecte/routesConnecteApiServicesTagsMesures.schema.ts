import { z } from 'zod';
import {
  idsMesuresUniques,
  schemaTags,
} from './routesConnecteApiServiceTagsMesures.schema.js';

const sansTagAjouteEtRetire = ({
  ajoutes,
  retires,
}: {
  ajoutes: string[];
  retires: string[];
}) => !ajoutes.some((tag) => retires.includes(tag));

const idsServicesUniques = (services: { idService: string }[]) =>
  new Set(services.map((s) => s.idService)).size === services.length;

export const schemaPatchTagsMesuresDesServices = () => ({
  services: z
    .array(
      z.strictObject({
        idService: z.uuid(),
        mesures: z
          .array(
            z
              .strictObject({
                idMesure: z.string().nonempty(),
                ajoutes: schemaTags(),
                retires: schemaTags(),
              })
              .refine(sansTagAjouteEtRetire)
          )
          .min(1)
          .max(200)
          .refine(idsMesuresUniques),
      })
    )
    .min(1)
    .refine(idsServicesUniques),
});
