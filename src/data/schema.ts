import { z } from 'zod';

export const substanceSchema = z.object({
  id: z.string(),
  name: z.string(),
  formula: z.string(),
  state: z.enum(['aqueous', 'solid', 'liquid', 'gas']),
  color: z.string(),
  toxic: z.boolean().optional().default(false),
  indicator: z.boolean().optional().default(false),
});

export type Substance = z.infer<typeof substanceSchema>;

export const reactionSchema = z.object({
  id: z.number(),
  equation: z.string(),
  arabic: z.string(),
  reactants: z.array(z.string()).nonempty(),
  products: z.array(z.string()).nonempty(),
  heatRequired: z.boolean().optional().default(false),
  exothermic: z.boolean().optional(),
  effect: z.string(),
  toxic: z.boolean().optional().default(false),
});

export type Reaction = z.infer<typeof reactionSchema>;
