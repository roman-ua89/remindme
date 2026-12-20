import { zodResolver } from '@hookform/resolvers/zod';
import { PlusIcon } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { FieldError } from '@/components/shared/FieldError';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useCreateCategory } from '@/features/categories/queries/use-create-category';
import { createCategoryFormSchema } from '@/features/categories/schemas';
import type { CreateCategoryFormValues } from '@/features/categories/schemas';

export const AddCategoryPopover = () => {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);
    const { mutate: createCategory, isPending } = useCreateCategory();

    const form = useForm<CreateCategoryFormValues>({
        resolver: zodResolver(createCategoryFormSchema),
        defaultValues: {
            name: '',
        },
    });

    const { control, handleSubmit, reset } = form;
    const name = useWatch({ control, name: 'name' });

    const onSubmit = (values: CreateCategoryFormValues) => {
        createCategory(values, {
            onSuccess: () => {
                reset();
                setOpen(false);
            },
        });
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger
                render={
                    <Button>
                        <PlusIcon />
                        {t('categories.addCategory')}
                    </Button>
                }
            />
            <PopoverContent align='end' className='w-64 rounded-2xl'>
                <form className='grid gap-4' onSubmit={handleSubmit(onSubmit)}>
                    <Controller
                        control={control}
                        name='name'
                        render={({ field, fieldState }) => (
                            <div className='grid gap-2'>
                                <Label htmlFor='category-name'>{t('categories.nameLabel')}</Label>
                                <Input
                                    id='category-name'
                                    placeholder={t('categories.namePlaceholder')}
                                    aria-invalid={fieldState.invalid}
                                    {...field}
                                />
                                <FieldError message={fieldState.error?.message} />
                            </div>
                        )}
                    />
                    <Button type='submit' variant='positive' className='w-full' disabled={isPending || !name.trim()}>
                        {isPending ? t('categories.saving') : t('common.save')}
                    </Button>
                </form>
            </PopoverContent>
        </Popover>
    );
};
