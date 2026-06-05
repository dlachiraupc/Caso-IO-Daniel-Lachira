import { z } from 'zod';

export const CardIssueSchema = z.object({
  documentType: z.literal('DNI'),
  documentNumber: z.string().regex(/^\d{8}$/, 'Debe tener 8 dígitos numéricos'),
  email: z.string().email('Email inválido'),
  age: z.number().int().min(18, 'Debe ser mayor de edad'),
  cardType: z.literal('VISA'),
  currency: z.enum(['PEN', 'USD']),
  forceError: z.boolean().default(false),
});

export type CardIssueInput = z.infer<typeof CardIssueSchema>;
