import { Bell, Database, Lock, Monitor, Play, Sun, TriangleAlert, User } from 'lucide-react';

import { DELETE_ACCOUNT_SECTION_ID } from '@/features/account/components/DeleteAccountCard';
import { PASSWORD_SECURITY_SECTION_ID } from '@/features/account/components/PasswordSecurityCard';
import { cn } from '@/lib/utils';

type SettingsSection = {
    label: string;
    icon: typeof User;
    /** Icon tile colours. Disabled items keep them; only the label is muted. */
    tileClassName: string;
    /** In-page anchor of a section shown on the Profile page. */
    href?: string;
};

/** The sections are listed for the layout. Only Profile has a page; Password & security and Delete account are cards on it; the others are "Later". */
const SECTIONS: SettingsSection[] = [
    { label: 'Profile', icon: User, tileClassName: 'bg-block-text-soft text-block-text' },
    {
        label: 'Password & security',
        icon: Lock,
        tileClassName: 'bg-block-link-soft text-block-link',
        href: `#${PASSWORD_SECURITY_SECTION_ID}`,
    },
    { label: 'Sessions', icon: Monitor, tileClassName: 'bg-block-code-soft text-block-code' },
    { label: 'Revision', icon: Play, tileClassName: 'bg-block-list-soft text-block-list' },
    { label: 'Notifications', icon: Bell, tileClassName: 'bg-block-image-soft text-block-image' },
    { label: 'Appearance', icon: Sun, tileClassName: 'bg-block-image-soft text-block-image' },
    { label: 'Your data', icon: Database, tileClassName: 'bg-block-link-soft text-block-link' },
    { label: 'Delete account', icon: TriangleAlert, tileClassName: 'bg-destructive-soft text-destructive', href: `#${DELETE_ACCOUNT_SECTION_ID}` },
];

const ACTIVE_SECTION = 'Profile';

const TILE_CLASS = 'flex size-7 shrink-0 items-center justify-center rounded-[8px]';

export const AccountSettingsNav = () => (
    <nav aria-label='Settings sections' className='flex flex-col gap-1 md:sticky md:top-6'>
        {SECTIONS.map(({ label, icon: Icon, tileClassName, href }) =>
            href ? (
                <a
                    key={label}
                    href={href}
                    className='flex h-10 items-center gap-2.5 rounded-xl px-3 text-[15px] font-medium text-foreground/80 hover:bg-card hover:text-foreground'
                >
                    <span className={cn(TILE_CLASS, tileClassName)}>
                        <Icon aria-hidden='true' className='size-[15px]' />
                    </span>
                    {label}
                </a>
            ) : label === ACTIVE_SECTION ? (
                <span
                    key={label}
                    aria-current='page'
                    className='flex h-10 items-center gap-2.5 rounded-xl border border-border bg-card px-3 text-[15px] font-semibold'
                >
                    <span className={cn(TILE_CLASS, tileClassName)}>
                        <Icon aria-hidden='true' className='size-[15px]' />
                    </span>
                    {label}
                </span>
            ) : (
                <button
                    key={label}
                    type='button'
                    disabled
                    className='flex h-10 items-center gap-2.5 rounded-xl px-3 text-left text-[15px] font-medium text-muted-foreground disabled:cursor-not-allowed'
                >
                    <span className={cn(TILE_CLASS, tileClassName)}>
                        <Icon aria-hidden='true' className='size-[15px]' />
                    </span>
                    <span className='min-w-0 flex-1 truncate'>{label}</span>
                    <span className='text-xs'>Later</span>
                </button>
            ),
        )}
    </nav>
);
