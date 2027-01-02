---
paths:
  - "frontend/src/features/**/*.tsx"
  - "frontend/src/features/*/schemas.ts"
---

# Frontend forms

- Use react-hook-form with `zodResolver`. Keep the Zod schema in the feature's `schemas.ts`, never in a component, and type the form values with `z.infer`.
- Every constraint has a message, and the message is a translation key such as `'topics.validation.nameRequired'`, never English text (admin forms are the exception: they stay English). `FieldError` translates it.
- Add `.trim()` to names, titles and other one-line text. Never trim passwords, code or list rows.
- Every input is a `Controller`. It renders a `Label` with `htmlFor` matching the input's `id` (an input with no visible label, such as list rows, has an `aria-label` instead), `aria-invalid={fieldState.invalid}`, and `<FieldError message={fieldState.error?.message} />`. This includes custom editors and each `useFieldArray` sub-field.
- Show an array-level error once, under the list.
- A submit button needs `type='submit'`: our `Button` defaults to `type='button'`.

Example, from `features/topics/components/AddTopicPopover.tsx`:

```tsx
<Controller
    control={control}
    name='name'
    render={({ field, fieldState }) => (
        <div className='grid gap-2'>
            <Label htmlFor='topic-name'>{t('topics.nameLabel')}</Label>
            <Input id='topic-name' placeholder={t('topics.namePlaceholder')} aria-invalid={fieldState.invalid} {...field} />
            <FieldError message={fieldState.error?.message} />
        </div>
    )}
/>
```

For the rest (contracts, API field errors, unsaved-changes dialogs), see the [Forms section](../../frontend/docs/ARCHITECTURE.md#forms) of `frontend/docs/ARCHITECTURE.md`.
