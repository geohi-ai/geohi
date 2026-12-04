import { z } from 'zod';
import { PROVIDERS } from './types.js';

export const selectedProvidersSchema = z.array(z.enum(PROVIDERS))
  .min(1, 'Select at least one provider')
  .max(PROVIDERS.length)
  .refine((providers) => new Set(providers).size === providers.length, {
    message: 'Duplicate providers are not allowed'
  });

