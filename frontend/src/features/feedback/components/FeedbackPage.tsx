import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from '@tanstack/react-router';
import { Send } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { FEEDBACK_MESSAGE_MAX_LENGTH, FEEDBACK_TITLE_MAX_LENGTH, canSendFeedback } from '@remindme/contracts/feedback';
import type { FeedbackType } from '@remindme/contracts/feedback';

import { AppHeader } from '@/components/layout/AppHeader';
import { PageContainer } from '@/components/layout/PageContainer';
import { FieldError } from '@/components/shared/FieldError';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useCurrentUser } from '@/features/auth/queries/use-current-user';
import { FeedbackTypeSwitch } from '@/features/feedback/components/FeedbackTypeSwitch';
import { useSendFeedback } from '@/features/feedback/queries/use-send-feedback';
import { createFeedbackFormSchema } from '@/features/feedback/schemas';
import type { FeedbackFormValues } from '@/features/feedback/schemas';
import { buildFeedbackPayload } from '@/features/feedback/utils/build-feedback-payload';
import { getCurrentLanguage } from '@/i18n';
import { translateApiMessage } from '@/i18n/translate';
import { ApiClientError } from '@/lib/api-client';
import { APP_VERSION } from '@/lib/app-version';

type FeedbackPageProps = {
    /** The type to preselect: Idea unless the link asked for Bug or Other. */
    type: FeedbackType;
    /** The page the user came from, already a safe path. A successful send returns there; without it, Home. */
    from?: string;
};

export const FeedbackPage = ({ type, from }: FeedbackPageProps) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { data: user } = useCurrentUser();
    const isGuest = !user;
    const { mutate: sendFeedback, isPending } = useSendFeedback();

    const resolver = useMemo(() => zodResolver(createFeedbackFormSchema(isGuest)), [isGuest]);

    const form = useForm<FeedbackFormValues>({
        resolver,
        mode: 'onTouched',
        defaultValues: { type, title: '', message: '', email: '' },
    });

    const { control, handleSubmit, setError, setValue } = form;
    const [title, message] = useWatch({ control, name: ['title', 'message'] });
    const titleLength = title.length;
    const messageLength = message.length;
    const canSend = canSendFeedback(title, message);

    // The footer's Found a bug? link can open this same page with another type; the form follows the link.
    useEffect(() => {
        setValue('type', type);
    }, [type, setValue]);

    const returnToFrom = () => void (from ? navigate({ href: from }) : navigate({ to: '/' }));

    // Field errors from the API appear under their field; the rest reaches the toast from the mutation.
    const showFieldErrors = (error: unknown) => {
        if (!(error instanceof ApiClientError) || !error.fieldErrors) return;

        for (const fieldError of error.fieldErrors) {
            const { field } = fieldError;
            if (field === 'title' || field === 'message' || field === 'email') setError(field, { message: translateApiMessage(fieldError) });
        }
    };

    const onSubmit = (values: FeedbackFormValues) => {
        const payload = buildFeedbackPayload(values, {
            isGuest,
            page: from,
            language: getCurrentLanguage(),
            appVersion: APP_VERSION,
            userAgent: navigator.userAgent,
            screenSize: `${window.screen.width}x${window.screen.height}`,
        });

        sendFeedback(payload, {
            onSuccess: returnToFrom,
            onError: showFieldErrors,
        });
    };

    return (
        <>
            <AppHeader />
            <PageContainer className='flex flex-col gap-6 pt-6 pb-20'>
                <div className='flex flex-col gap-2.5'>
                    <Breadcrumb>
                        <BreadcrumbList>
                            <BreadcrumbItem>
                                <BreadcrumbLink render={<Link to='/' />}>{t('common.breadcrumb.home')}</BreadcrumbLink>
                            </BreadcrumbItem>
                            <BreadcrumbSeparator />
                            <BreadcrumbItem>
                                <BreadcrumbPage>{t('feedback.title')}</BreadcrumbPage>
                            </BreadcrumbItem>
                        </BreadcrumbList>
                    </Breadcrumb>
                    <h1 className='font-heading text-4xl font-medium tracking-tight'>{t('feedback.title')}</h1>
                    <p className='text-[15px] text-muted-foreground'>{t('feedback.lead')}</p>
                </div>

                <Card className='max-w-[680px] rounded-[22px] border border-border p-7 ring-0'>
                    <form noValidate className='flex flex-col gap-[22px]' onSubmit={handleSubmit(onSubmit)}>
                        <Controller
                            control={control}
                            name='type'
                            render={({ field }) => <FeedbackTypeSwitch value={field.value} onChange={field.onChange} />}
                        />

                        <Controller
                            control={control}
                            name='title'
                            render={({ field, fieldState }) => (
                                <div className='grid gap-2'>
                                    <div className='flex items-baseline justify-between gap-3'>
                                        <Label htmlFor='feedback-title'>{t('feedback.fields.subject')}</Label>
                                        <span className='text-xs text-muted-foreground tabular-nums'>
                                            {t('feedback.counter', { length: titleLength, max: FEEDBACK_TITLE_MAX_LENGTH })}
                                        </span>
                                    </div>
                                    <Input
                                        id='feedback-title'
                                        placeholder={t('feedback.placeholders.subject')}
                                        aria-invalid={fieldState.invalid}
                                        {...field}
                                    />
                                    <FieldError message={fieldState.error?.message} />
                                </div>
                            )}
                        />

                        <Controller
                            control={control}
                            name='message'
                            render={({ field, fieldState }) => (
                                <div className='grid gap-2'>
                                    <div className='flex items-baseline justify-between gap-3'>
                                        <Label htmlFor='feedback-message'>{t('feedback.fields.message')}</Label>
                                        <span className='text-xs text-muted-foreground tabular-nums'>
                                            {t('feedback.counter', { length: messageLength, max: FEEDBACK_MESSAGE_MAX_LENGTH })}
                                        </span>
                                    </div>
                                    <Textarea
                                        id='feedback-message'
                                        rows={7}
                                        className='min-h-44'
                                        placeholder={t('feedback.placeholders.message')}
                                        aria-invalid={fieldState.invalid}
                                        {...field}
                                    />
                                    <FieldError message={fieldState.error?.message} />
                                </div>
                            )}
                        />

                        {isGuest ? (
                            <Controller
                                control={control}
                                name='email'
                                render={({ field, fieldState }) => (
                                    <div className='grid gap-2'>
                                        <Label htmlFor='feedback-email'>{t('feedback.fields.email')}</Label>
                                        <Input
                                            id='feedback-email'
                                            type='email'
                                            autoComplete='email'
                                            placeholder={t('feedback.placeholders.email')}
                                            aria-invalid={fieldState.invalid}
                                            {...field}
                                        />
                                        <FieldError message={fieldState.error?.message} />
                                    </div>
                                )}
                            />
                        ) : null}

                        <div className='flex justify-start'>
                            <Button
                                type='submit'
                                variant='positive'
                                size='lg'
                                disabled={isPending || !canSend}
                                className='disabled:cursor-default disabled:text-positive-foreground'
                            >
                                <Send />
                                {t('feedback.send')}
                            </Button>
                        </div>
                    </form>
                </Card>
            </PageContainer>
        </>
    );
};
