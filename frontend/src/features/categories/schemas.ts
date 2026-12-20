import { z } from 'zod';

// The messages are translation keys: FieldError shows them translated (see `translateMessage`).
export const createCategoryFormSchema = z.object({
    name: z.string().trim().min(1, 'categories.validation.nameRequired').max(100, 'categories.validation.nameTooLong'),
});

export type CreateCategoryFormValues = z.infer<typeof createCategoryFormSchema>;

export const updateCategoryFormSchema = z.object({
    name: z.string().trim().min(1, 'categories.validation.nameRequired').max(100, 'categories.validation.nameTooLong'),
});

export type UpdateCategoryFormValues = z.infer<typeof updateCategoryFormSchema>;
