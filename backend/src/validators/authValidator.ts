import { z } from 'zod';

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters'),
    email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Za-z]/, 'Password must include at least one letter')
      .regex(/[0-9]/, 'Password must include at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    rememberMe: z.boolean().optional().default(true),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional().default(true),
});

export const preferencesSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']).optional(),
  language: z.enum(['EN', 'ES', 'FR']).optional(),
  currencySymbol: z.enum(['₹', '$']).optional(),
  weeklyWorkoutGoal: z.number().int().min(1).max(14).optional(),
  selectedDate: z.string().optional(),
  analysisWeights: z
    .object({
      work: z.number().min(0).max(100),
      fitness: z.number().min(0).max(100),
      selfCare: z.number().min(0).max(100),
      diet: z.number().min(0).max(100),
      habits: z.number().min(0).max(100),
    })
    .refine(
      (w) => w.work + w.fitness + w.selfCare + w.diet + w.habits === 100,
      'Category weights must sum to 100%'
    )
    .optional(),
});
