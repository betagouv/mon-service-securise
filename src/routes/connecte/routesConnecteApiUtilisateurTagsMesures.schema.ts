import { z } from 'zod';

export const schemaParamsTag = () => ({
  tag: z.string().nonempty().max(50),
});

export const schemaPatchTagMesures = () => ({
  apres: z.string().trim().nonempty().max(50),
});
