import { z } from 'zod';

export const schemaDeleteTagMesures = () => ({
  tag: z.string().trim().nonempty().max(50),
  idServices: z.array(z.uuid()).min(1),
});

export const schemaPatchTagMesures = () => ({
  avant: z.string().nonempty().max(50),
  apres: z.string().trim().nonempty().max(50),
  idServices: z.array(z.uuid()).min(1),
});
