import { z } from 'zod';

export const createJourneySchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(255),
  description: z.string().max(1000).optional(),
  type: z.enum(['prototype', 'live']),
  subtype: z.enum(['onboarding', 'checkout', 'activation', 'retention', 'referral', 'upgrade', 'other']),
  platformType: z.enum(['mobile_app', 'mobile_web', 'tablet', 'desktop']),
  industryOverride: z.string().optional(),
  geographyOverride: z.string().optional(),
});

export const createStepSchema = z.object({
  name: z.string().min(1).max(255),
  stepOrder: z.number().int().min(1),
  screenshotUrl: z.string().url().optional(),
  conversionRate: z.number().min(0).max(100).optional(),
});

export const upsertStepsSchema = z.object({
  steps: z.array(createStepSchema).min(1, 'At least one step is required').max(20),
});

export type CreateJourneyData = z.infer<typeof createJourneySchema>;
export type CreateStepData = z.infer<typeof createStepSchema>;
export type UpsertStepsData = z.infer<typeof upsertStepsSchema>;
