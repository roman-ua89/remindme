import { zodResolver } from '@hookform/resolvers/zod';
import type { User } from '@remindme/contracts/auth';
import { format } from 'date-fns';
import { Check } from 'lucide-react';
import { useEffect } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';

import { FieldError } from '@/components/shared/FieldError';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { profileFormSchema } from '@/features/account/schemas';
import type { ProfileFormValues } from '@/features/account/schemas';
import { useUpdateProfile } from '@/features/account/queries/use-update-profile';
import { getUserInitial } from '@/features/auth/utils/user-initial';

type ProfileCardProps = {
    user: User;
    /** True while the Change email card is shown, which replaces the Change button. */
    isEmailFormVisible: boolean;
    onChangeEmail: () => void;
};

export const ProfileCard = ({ user, isEmailFormVisible, onChangeEmail }: ProfileCardProps) => {
    const { mutate: updateProfile, isPending } = useUpdateProfile();

    const form = useForm<ProfileFormValues>({
        resolver: zodResolver(profileFormSchema, undefined, { raw: true }),
        mode: 'onChange',
        defaultValues: { displayName: user.displayName ?? '' },
    });

    const {
        control,
        handleSubmit,
        reset,
        formState: { isValid },
    } = form;

    // Compared trimmed, as the API stores it: a name that only gained or lost spaces is not a change to save.
    const displayName = useWatch({ control, name: 'displayName' });
    const isUnchanged = displayName.trim() === (user.displayName ?? '');

    // Once the saved name changes (after a save), the form takes it as its clean value, so Save goes disabled again.
    useEffect(() => {
        reset({ displayName: user.displayName ?? '' });
    }, [user.displayName, reset]);

    const onSubmit = (values: ProfileFormValues) => {
        updateProfile(values, {
            // Each successful save makes the saved name the form's clean value, so Save goes disabled again.
            onSuccess: (saved) => reset({ displayName: saved.displayName ?? '' }),
        });
    };

    return (
        <Card className='gap-4.5 rounded-2xl p-6 px-6.5 hover:ring-foreground/10'>
            <div className='flex flex-col gap-1'>
                <h2 className='font-heading text-2xl font-medium tracking-tight'>Profile</h2>
                <p className='text-sm text-muted-foreground'>How you appear in RemindMe and where we send emails.</p>
            </div>

            <div className='flex items-center gap-4.5'>
                <span
                    aria-hidden='true'
                    className='flex size-16 shrink-0 items-center justify-center rounded-full bg-primary-soft font-heading text-2xl font-medium text-primary-hover'
                >
                    {getUserInitial(user)}
                </span>
                <div className='flex min-w-0 flex-col gap-0.5'>
                    <span className='truncate text-lg font-semibold'>{user.displayName ?? user.email}</span>
                    <span className='text-sm text-muted-foreground'>Member since {format(new Date(user.createdAt), 'd MMM yyyy')}</span>
                </div>
            </div>

            <form className='flex flex-col gap-4' noValidate onSubmit={handleSubmit(onSubmit)}>
                <Controller
                    control={control}
                    name='displayName'
                    render={({ field, fieldState }) => (
                        <div className='grid gap-2'>
                            <Label htmlFor='displayName'>Display name</Label>
                            <Input id='displayName' autoComplete='nickname' aria-invalid={fieldState.invalid} {...field} />
                            <FieldError message={fieldState.error?.message} />
                        </div>
                    )}
                />

                <div className='grid gap-2'>
                    <span className='text-sm leading-none font-medium'>Email</span>
                    <div className='flex h-11 items-center gap-2.5 rounded-md border border-border bg-muted pr-1.5 pl-3.5'>
                        <span className='min-w-0 flex-1 break-all text-base'>{user.email}</span>
                        {isEmailFormVisible ? null : (
                            <Button type='button' variant='secondary' size='sm' onClick={onChangeEmail}>
                                Change
                            </Button>
                        )}
                    </div>
                </div>

                <div className='flex justify-end'>
                    <Button type='submit' variant='positive' disabled={isPending || isUnchanged || !isValid}>
                        <Check />
                        Save profile
                    </Button>
                </div>
            </form>
        </Card>
    );
};
