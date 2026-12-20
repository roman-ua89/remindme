import { zodResolver } from '@hookform/resolvers/zod';
import { PencilIcon } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { FieldError } from '@/components/shared/FieldError';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useUpdateTopic } from '@/features/topics/queries/use-update-topic';
import { updateTopicFormSchema } from '@/features/topics/schemas';
import type { UpdateTopicFormValues } from '@/features/topics/schemas';
import type { Topic } from '@/features/topics/types';
import { Tooltip, TooltipContent, TooltipTrigger } from '#/components/ui/tooltip.tsx';

type EditTopicPopoverProps = {
    topic: Topic;
    /** Styling of the round trigger button, e.g. the row action colours */
    triggerClassName?: string;
};

export const EditTopicPopover = ({ topic, triggerClassName }: EditTopicPopoverProps) => {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);
    const { mutate: updateTopic, isPending } = useUpdateTopic(topic.categoryId);
    const inputId = `topic-edit-name-${topic.id}`;

    const form = useForm<UpdateTopicFormValues>({
        resolver: zodResolver(updateTopicFormSchema),
        defaultValues: {
            name: topic.name,
        },
    });

    const { control, handleSubmit, reset } = form;

    const handleOpenChange = (nextOpen: boolean) => {
        setOpen(nextOpen);

        if (nextOpen) {
            reset({ name: topic.name });
        }
    };

    const handleCancel = () => {
        reset({ name: topic.name });
        setOpen(false);
    };

    const onSubmit = (values: UpdateTopicFormValues) => {
        updateTopic(
            { topicId: topic.id, payload: values },
            {
                onSuccess: () => {
                    reset({ name: values.name });
                    setOpen(false);
                },
            },
        );
    };

    return (
        <Popover open={open} onOpenChange={handleOpenChange}>
            <Tooltip>
                <TooltipTrigger render={<span className='inline-flex' />}>
                    <PopoverTrigger
                        render={
                            <Button variant='ghost' size='icon' aria-label={t('topics.editLabel')} className={triggerClassName}>
                                <PencilIcon />
                            </Button>
                        }
                    />
                </TooltipTrigger>
                <TooltipContent>
                    <p>{t('topics.editTooltip')}</p>
                </TooltipContent>
            </Tooltip>
            <PopoverContent align='end' className='w-64 rounded-2xl'>
                <form className='grid gap-4' onSubmit={handleSubmit(onSubmit)}>
                    <Controller
                        control={control}
                        name='name'
                        render={({ field, fieldState }) => (
                            <div className='grid gap-2'>
                                <Label htmlFor={inputId}>{t('topics.nameLabel')}</Label>
                                <Input id={inputId} placeholder={t('topics.namePlaceholder')} aria-invalid={fieldState.invalid} {...field} />
                                <FieldError message={fieldState.error?.message} />
                            </div>
                        )}
                    />
                    <div className='flex gap-2'>
                        <Button type='button' variant='outline' className='flex-1' onClick={handleCancel}>
                            {t('common.cancel')}
                        </Button>
                        <Button type='submit' variant='positive' className='flex-1' disabled={isPending}>
                            {isPending ? t('topics.saving') : t('common.save')}
                        </Button>
                    </div>
                </form>
            </PopoverContent>
        </Popover>
    );
};
