import { z } from 'zod';

export const lineItemSchema = z.object({
	description: z.string().min(1),
	quantity: z.number().positive(),
	unitPrice: z.number().nonnegative(),
	amount: z.number().nonnegative(),
});

export const invoiceSchema = z.object({
	invoiceNumber: z.string().min(1),
	issuer: z.string().min(1),
	issueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'issueDate must be ISO YYYY-MM-DD'),
	currency: z.string().regex(/^[A-Z]{3}$/, 'currency must be 3 uppercase letters'),
	lineItems: z.array(lineItemSchema).min(1),
	subtotal: z.number().nonnegative(),
	taxRate: z.number().min(0).max(1),
	taxAmount: z.number().nonnegative(),
	total: z.number().nonnegative(),
});

export type LineItem = z.infer<typeof lineItemSchema>;
export type Invoice = z.infer<typeof invoiceSchema>;