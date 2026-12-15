import { z } from 'zod';

export const schemaDeleteTagMesures = () => ({
  tag: z.string().trim().nonempty().max(50),
  idServices: z.array(z.uuid()).min(1),
});
