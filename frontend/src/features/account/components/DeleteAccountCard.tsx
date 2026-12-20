import { zodResolver } from '@hookform/resolvers/zod';
import type { User } from '@remindme/contracts/auth';
import { TriangleAlert } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Trans, useTranslation } from 'react-i18next';

import { FieldError } from '@/components/shared/FieldError';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useDeleteAccount } from '@/features/account/queries/use-delete-account';
import { createDeleteAccountFormSchema } from '@/features/account/schemas';
import type { DeleteAccountFormValues } from '@/features/account/schemas';
import { useLibraryStats } from '@/features/stats/queries/use-library-stats';
import { translateApiMessage } from '@/i18n/translate';
import { ApiClientError } from '@/lib/api-client';

type DeleteAccountCardProps = {
    user: User;
};

/** The id the settings nav links to. */
export const DELETE_ACCOUNT_SECTION_ID = 'delete-account';

const EMPTY_VALUES: DeleteAccountFormValues = { currentPassword: '', confirmEmail: '' };

export const DeleteAccountCard = ({ user }: DeleteAccountCardProps) => {
    const { t } = useTranslation();
    const { data: stats } = useLibraryStats();
    const { mutate: deleteAccount, isPending } = useDeleteAccount();
    const [isDialogOpen, setIsDialogOpen] = useState(false);

    const resolver = useMemo(() => zodResolver(createDeleteAccountFormSchema(user.email)), [user.email]);

    const {
        control,
        handleSubmit,
        reset,
        setError,
        formState: { isValid },
    } = useForm<DeleteAccountFormValues>({
        resolver,
        mode: 'onChange',
        defaultValues: EMPTY_VALUES,
    });

    const library = stats
        ? t('account.delete.library', {
              categories: t('account.delete.categories', { count: stats.categoriesCount }),
              topics: t('account.delete.topics', { count: stats.topicsCount }),
              cards: t('account.delete.cards', { count: stats.entitiesCount }),
          })
        : t('account.delete.libraryAll');

    const handleOpenChange = (open: boolean) => {
        // The dialog stays open while the request runs, so its outcome is visible.
        if (isPending) return;
        setIsDialogOpen(open);
        if (!open) reset(EMPTY_VALUES);
    };

    // Field errors from the API (a wrong password) appear under their field, not as a toast.
    const showFieldErrors = (error: unknown) => {
        if (!(error instanceof ApiClientError) || !error.fieldErrors) return;

        for (const fieldError of error.fieldErrors) {
            const { field } = fieldError;
            if (field === 'currentPassword' || field === 'confirmEmail') setError(field, { message: translateApiMessage(fieldError) });
        }
    };

    const onSubmit = (values: DeleteAccountFormValues) => {
        deleteAccount(values, { onError: showFieldErrors });
    };

    return (
        <Card
            id={DELETE_ACCOUNT_SECTION_ID}
            aria-labelledby='delete-account-title'
            className='scroll-mt-6 gap-4.5 rounded-2xl bg-destructive-soft/25 p-6 px-6.5 ring-destructive/20 hover:ring-destructive/20'
        >
            <div className='flex items-start gap-3.5'>
                <span
                    aria-hidden='true'
                    className='flex size-10 shrink-0 items-center justify-center rounded-[8px] bg-destructive-soft text-destructive'
                >
                    <TriangleAlert className='size-[17px]' />
                </span>
                <div className='flex flex-col gap-1'>
                    <h2 id='delete-account-title' className='font-heading text-2xl font-medium tracking-tight'>
                        {t('account.delete.title')}
                    </h2>
                    <p className='text-sm text-muted-foreground'>{t('account.delete.description', { library })}</p>
                </div>
            </div>

            <div className='flex flex-col gap-4 rounded-[14px] bg-card px-4 py-3.5 ring-1 ring-destructive/20 sm:flex-row sm:items-center sm:justify-between'>
                <span className='text-[13px] text-muted-foreground'>{t('account.delete.note')}</span>

                <AlertDialog open={isDialogOpen} onOpenChange={handleOpenChange}>
                    <AlertDialogTrigger render={<Button variant='destructive'>{t('account.delete.open')}</Button>} />
                    <AlertDialogContent>
                        <form className='flex flex-col gap-4' noValidate onSubmit={handleSubmit(onSubmit)}>
                            <AlertDialogHeader>
                                <AlertDialogTitle>{t('account.delete.dialogTitle')}</AlertDialogTitle>
                                <AlertDialogDescription>
                                    <Trans
                                        i18nKey='account.delete.dialogText'
                                        values={{ email: user.email }}
                                        components={{ strong: <strong className='font-semibold text-foreground' /> }}
                                    />
                                </AlertDialogDescription>
                            </AlertDialogHeader>

                            <Controller
                                control={control}
                                name='currentPassword'
                                render={({ field, fieldState }) => (
                                    <div className='grid content-start gap-2'>
                                        <Label htmlFor='deleteAccountPassword'>{t('auth.fields.password')}</Label>
                                        <Input
                                            id='deleteAccountPassword'
                                            type='password'
                                            autoComplete='current-password'
                                            aria-invalid={fieldState.invalid}
                                            {...field}
                                        />
                                        <FieldError message={fieldState.error?.message} />
                                    </div>
                                )}
                            />

                            <Controller
                                control={control}
                                name='confirmEmail'
                                render={({ field, fieldState }) => (
                                    <div className='grid content-start gap-2'>
                                        <Label htmlFor='deleteAccountEmail'>{t('account.delete.typeEmail')}</Label>
                                        <Input
                                            id='deleteAccountEmail'
                                            type='email'
                                            autoComplete='off'
                                            spellCheck={false}
                                            aria-invalid={fieldState.invalid}
                                            {...field}
                                        />
                                        <FieldError message={fieldState.error?.message} />
                                    </div>
                                )}
                            />

                            <AlertDialogFooter className='pt-1'>
                                <AlertDialogCancel disabled={isPending}>{t('common.cancel')}</AlertDialogCancel>
                                <AlertDialogAction
                                    type='submit'
                                    variant='destructive'
                                    className='bg-destructive text-white hover:bg-destructive/90'
                                    disabled={isPending || !isValid}
                                >
                                    {t('account.delete.confirm')}
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </form>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </Card>
    );
};
