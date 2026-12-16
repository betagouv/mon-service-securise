import { z } from 'zod';

export const saisieLibre = () => z.string().max(4_000);
