import { useNavigate, useSearch } from '@tanstack/react-router';
import { useState } from 'react';
import type { ComponentType } from 'react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { CheckEmailView } from '@/features/auth/components/CheckEmailView';
import { ForgotPasswordForm } from '@/features/auth/components/ForgotPasswordForm';
import { LoginForm } from '@/features/auth/components/LoginForm';
import { RegisterForm } from '@/features/auth/components/RegisterForm';
import type { AuthView } from '@/features/auth/constants';

const VIEWS: Record<AuthView, { title: string; description: string; Form: ComponentType }> = {
    login: {
        title: 'Sign in',
        description: 'Enter your email and password to continue.',
        Form: LoginForm,
    },
    register: {
        title: 'Create account',
        description: 'Enter an email and a password to get started.',
        Form: RegisterForm,
    },
    forgot: {
        title: 'Forgot password',
        description: 'Enter your email and we will send you a link to reset your password.',
        Form: ForgotPasswordForm,
    },
    'check-email': {
        title: 'Check your email',
        description: 'Open the link we emailed you to verify your address, then sign in with your password. It works for 24 hours.',
        Form: CheckEmailView,
    },
};

type AuthDialogProps = {
    /** Text of the header button that opens the dialog (translated by the header). */
    triggerLabel: string;
};

/** Header "Log in" button plus the auth dialog. The open view lives in the home page URL (`/?auth=login`, `register`, `forgot` or `check-email`). */
export const AuthDialog = ({ triggerLabel }: AuthDialogProps) => {
    const { auth } = useSearch({ strict: false });
    const navigate = useNavigate();

    // Keep the last open view while the dialog fades out, so closing "Create account" doesn't flash "Sign in".
    const [lastView, setLastView] = useState<AuthView>('login');
    if (auth !== undefined && auth !== lastView) setLastView(auth);

    const { title, description, Form } = VIEWS[auth ?? lastView];

    const handleOpenChange = (open: boolean) => {
        void navigate({ to: '/', search: open ? { auth: 'login' } : {}, replace: !open });
    };

    return (
        <Dialog open={auth !== undefined} onOpenChange={handleOpenChange}>
            <DialogTrigger render={<Button variant='outline' size='default' className='text-[15px]' />}>{triggerLabel}</DialogTrigger>
            <DialogContent className='gap-5 sm:max-w-sm'>
                <DialogHeader className='pr-8'>
                    <DialogTitle className='text-lg font-semibold'>{title}</DialogTitle>
                    <DialogDescription>{description}</DialogDescription>
                </DialogHeader>
                <Form />
            </DialogContent>
        </Dialog>
    );
};
