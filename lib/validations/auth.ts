import { z } from 'zod';

// Example validation schema
export const signInSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export type SignInFormData = z.infer<typeof signInSchema>;

// Company creation schema (for future use)
export const companySchema = z.object({
  name: z.string().min(2, 'Company name must be at least 2 characters'),
  industry: z.string().min(1, 'Please select an industry'),
  companySize: z.string().min(1, 'Please select company size'),
  geography: z.string().min(1, 'Please select geography'),
  arrRange: z.string().optional(),
});

export type CompanyFormData = z.infer<typeof companySchema>;

// Journey creation schema (for future use)
export const journeySchema = z.object({
  name: z.string().min(2, 'Journey name must be at least 2 characters'),
  description: z.string().optional(),
  type: z.enum(['prototype', 'live']),
  keyResultIds: z.array(z.string().uuid()).optional(),
});

export type JourneyFormData = z.infer<typeof journeySchema>;
