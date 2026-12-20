import { z } from 'zod';

// The messages are translation keys: FieldError shows them translated (see `translateMessage`).
export const createTopicFormSchema = z.object({
    name: z.string().trim().min(1, 'topics.validation.nameRequired').max(100, 'topics.validation.nameTooLong'),
});

export type CreateTopicFormValues = z.infer<typeof createTopicFormSchema>;

export const updateTopicFormSchema = z.object({
    name: z.string().trim().min(1, 'topics.validation.nameRequired').max(100, 'topics.validation.nameTooLong'),
});

export type UpdateTopicFormValues = z.infer<typeof updateTopicFormSchema>;
