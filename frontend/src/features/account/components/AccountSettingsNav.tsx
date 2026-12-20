import type { ParseKeys } from 'i18next';
import { Link, useRouterState } from '@tanstack/react-router';
import {
    Bell,
    Database,
    LayoutDashboard,
    Lock,
    Monitor,
    MessageSquare,
    Play,
    ScrollText,
    Sun,
    TriangleAlert,
    User,
    Users,
    Wrench,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { DELETE_ACCOUNT_SECTION_ID } from '@/features/account/components/DeleteAccountCard';
import { PASSWORD_SECURITY_SECTION_ID } from '@/features/account/components/PasswordSecurityCard';
import { useAdminFeedbackUnreadCount } from '@/features/admin/queries/use-admin-feedback-unread-count';
import { useCurrentUser } from '@/features/auth/queries/use-current-user';
import { cn } from '@/lib/utils';

/** Pages that the nav links to. */
type SettingsRoute = '/account' | '/account/admin' | '/account/admin/feedback';

/** The label is a translation key, or for the admin sections (admin pages stay English) plain English text. */
type SettingsLabel = { labelKey: ParseKeys } | { label: string };

type SettingsSection = SettingsLabel & {
    icon: typeof User;
    /** Red icon tile for a destructive action (Delete account). Every other tile is neutral. Disabled items keep their tile; only the label is muted. */
    destructive?: boolean;
    /** Route of a section that has a page. The page the user is on is shown without a link. */
    to?: SettingsRoute;
    /** In-page anchor of a section shown on the Profile page. */
    href?: string;
    /** Also current on the pages under `to`, such as one message of Feedback. */
    activeOnSubpaths?: boolean;
    /** Shows the unread messages count next to the label. */
    showsUnreadCount?: boolean;
};

/** Profile has a page; Password & security and Delete account are cards on it; the others are "Later". */
const SECTIONS: SettingsSection[] = [
    { labelKey: 'account.nav.profile', icon: User, to: '/account' },
    {
        labelKey: 'account.nav.passwordSecurity',
        icon: Lock,
        href: `/account#${PASSWORD_SECURITY_SECTION_ID}`,
    },
    { labelKey: 'account.nav.sessions', icon: Monitor },
    { labelKey: 'account.nav.revision', icon: Play },
    { labelKey: 'account.nav.notifications', icon: Bell },
    { labelKey: 'account.nav.appearance', icon: Sun },
    { labelKey: 'account.nav.yourData', icon: Database },
    {
        labelKey: 'account.nav.deleteAccount',
        icon: TriangleAlert,
        destructive: true,
        href: `/account#${DELETE_ACCOUNT_SECTION_ID}`,
    },
];

/** Shown only to users with `users:manage`. Overview has a page; the others are "Later". */
const ADMIN_SECTIONS: SettingsSection[] = [
    { label: 'Overview', icon: LayoutDashboard, to: '/account/admin' },
    { label: 'Users', icon: Users },
    {
        label: 'Feedback',
        icon: MessageSquare,
        to: '/account/admin/feedback',
        activeOnSubpaths: true,
        showsUnreadCount: true,
    },
    { label: 'Audit log', icon: ScrollText },
    { label: 'Maintenance', icon: Wrench },
];

const TILE_CLASS = 'flex size-7 shrink-0 items-center justify-center rounded-[8px]';
const NEUTRAL_TILE_CLASS = 'bg-block-text-soft text-block-text';
const DESTRUCTIVE_TILE_CLASS = 'bg-destructive-soft text-destructive';
const LINK_CLASS = 'flex h-10 items-center gap-2.5 rounded-xl px-3 text-[15px] font-medium text-foreground/80 hover:bg-card hover:text-foreground';
const CURRENT_CLASS = 'flex h-10 items-center gap-2.5 rounded-xl border border-border bg-card px-3 text-[15px] font-semibold';
const LATER_CLASS =
    'flex h-10 items-center gap-2.5 rounded-xl px-3 text-left text-[15px] font-medium text-muted-foreground disabled:cursor-not-allowed';

const sectionId = (section: SettingsSection) => ('labelKey' in section ? section.labelKey : section.label);

const SettingsItem = ({ section, pathname, unreadCount }: { section: SettingsSection; pathname: string; unreadCount?: number }) => {
    const { t } = useTranslation();
    const { icon: Icon, destructive, to, href, activeOnSubpaths, showsUnreadCount } = section;
    const label = 'labelKey' in section ? t(section.labelKey) : section.label;
    const tile = (
        <span className={cn(TILE_CLASS, destructive ? DESTRUCTIVE_TILE_CLASS : NEUTRAL_TILE_CLASS)}>
            <Icon aria-hidden='true' className='size-[15px]' />
        </span>
    );
    const badge =
        showsUnreadCount && unreadCount ? (
            <span className='ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground tabular-nums'>
                {unreadCount}
                <span className='sr-only'> unread</span>
            </span>
        ) : null;

    const isCurrent = to !== undefined && (to === pathname || (activeOnSubpaths === true && pathname.startsWith(`${to}/`)));

    if (to !== undefined && isCurrent) {
        return (
            <span aria-current='page' className={CURRENT_CLASS}>
                {tile}
                {label}
                {badge}
            </span>
        );
    }

    if (to !== undefined) {
        return (
            <Link to={to} className={LINK_CLASS}>
                {tile}
                {label}
                {badge}
            </Link>
        );
    }

    if (href !== undefined) {
        return (
            <a href={href} className={LINK_CLASS}>
                {tile}
                {label}
            </a>
        );
    }

    return (
        <button type='button' disabled className={LATER_CLASS}>
            {tile}
            <span className='min-w-0 flex-1 truncate'>{label}</span>
            <span className='text-xs'>{t('account.later')}</span>
        </button>
    );
};

export const AccountSettingsNav = () => {
    const { t } = useTranslation();
    const pathname = useRouterState({ select: (state) => state.location.pathname });
    const { data: user } = useCurrentUser();
    const isAdmin = user?.permissions.includes('users:manage') ?? false;
    const { data: unreadFeedbackCount } = useAdminFeedbackUnreadCount({ enabled: isAdmin });

    return (
        <nav aria-label={t('account.navLabel')} className='flex flex-col gap-1 md:sticky md:top-6'>
            {SECTIONS.map((section) => (
                <SettingsItem key={sectionId(section)} section={section} pathname={pathname} />
            ))}

            {isAdmin ? (
                <div role='group' aria-label='Administration' className='flex flex-col gap-1 pt-4'>
                    <span aria-hidden='true' className='px-3 pb-1 text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase'>
                        Administration
                    </span>
                    {ADMIN_SECTIONS.map((section) => (
                        <SettingsItem key={sectionId(section)} section={section} pathname={pathname} unreadCount={unreadFeedbackCount} />
                    ))}
                </div>
            ) : null}
        </nav>
    );
};
