import { useNavigate, useSearch } from '@tanstack/react-router';
import { useState } from 'react';
import type { ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import type { ParseKeys } from 'i18next';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { CheckEmailView } from '@/features/auth/components/CheckEmailView';
import { ForgotPasswordForm } from '@/features/auth/components/ForgotPasswordForm';
import { LoginForm } from '@/features/auth/components/LoginForm';
import { RegisterForm } from '@/features/auth/components/RegisterForm';
import type { AuthView } from '@/features/auth/constants';

const VIEWS: Record<AuthView, { titleKey: ParseKeys; descriptionKey: ParseKeys; Form: ComponentType }> = {
    login: {
        titleKey: 'auth.dialog.login.title',
        descriptionKey: 'auth.dialog.login.description',
        Form: LoginForm,
    },
    register: {
        titleKey: 'auth.dialog.register.title',
        descriptionKey: 'auth.dialog.register.description',
        Form: RegisterForm,
    },
    forgot: {
        titleKey: 'auth.dialog.forgot.title',
        descriptionKey: 'auth.dialog.forgot.description',
        Form: ForgotPasswordForm,
    },
    'check-email': {
        titleKey: 'auth.dialog.checkEmail.title',
        descriptionKey: 'auth.dialog.checkEmail.description',
        Form: CheckEmailView,
    },
};

type AuthDialogProps = {
    /** Text of the header button that opens the dialog (translated by the header). */
    triggerLabel: string;
};

/** Header "Log in" button plus the auth dialog. The open view lives in the home page URL (`/?auth=login`, `register`, `forgot` or `check-email`). */
export const AuthDialog = ({ triggerLabel }: AuthDialogProps) => {
    const { t } = useTranslation();
    const { auth } = useSearch({ strict: false });
    const navigate = useNavigate();

    // Keep the last open view while the dialog fades out, so closing "Create account" doesn't flash "Sign in".
    const [lastView, setLastView] = useState<AuthView>('login');
    if (auth !== undefined && auth !== lastView) setLastView(auth);

    const { titleKey, descriptionKey, Form } = VIEWS[auth ?? lastView];

    const handleOpenChange = (open: boolean) => {
        void navigate({ to: '/', search: open ? { auth: 'login' } : {}, replace: !open, resetScroll: false });
    };

    return (
        <Dialog open={auth !== undefined} onOpenChange={handleOpenChange}>
            <DialogTrigger render={<Button variant='outline' size='default' className='text-[15px]' />}>{triggerLabel}</DialogTrigger>
            <DialogContent className='gap-5 sm:max-w-sm'>
                <DialogHeader className='pr-8'>
                    <DialogTitle className='text-lg font-semibold'>{t(titleKey)}</DialogTitle>
                    <DialogDescription>{t(descriptionKey)}</DialogDescription>
                </DialogHeader>
                <Form />
            </DialogContent>
        </Dialog>
    );
};
