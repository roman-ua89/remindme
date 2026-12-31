import { useNavigate } from '@tanstack/react-router';
import { Bug } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { useFeedbackFrom } from '@/components/layout/use-feedback-from';
import { cn } from '@/lib/utils';

/** "Found a bug?" pill: opens the feedback page with the bug type, from the page the user is on. Shared by AppFooter and SiteFooter. */
export const FoundBugButton = ({ className }: { className?: string }) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const from = useFeedbackFrom();

    return (
        <button
            type='button'
            className={cn(
                'group inline-flex h-9 shrink-0 items-center gap-[7px] rounded-full border border-border bg-card pr-3.5 pl-3 text-[13px] font-semibold text-muted-foreground shadow-footer-pill transition-colors outline-none hover:border-input hover:text-foreground focus-visible:border-input focus-visible:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50',
                className,
            )}
            onClick={() => void navigate({ to: '/feedback', search: { type: 'bug', from } })}
        >
            <Bug className='size-[15px] shrink-0 text-footer-pill-icon transition-colors group-hover:text-block-code group-focus-visible:text-block-code' />
            {t('common.footer.foundBug')}
        </button>
    );
};
