import type { AdminFeedbackFilter } from '@/features/admin/schemas';
import { ADMIN_FEEDBACK_FILTERS } from '@/features/admin/utils/feedback-list';
import { cn } from '@/lib/utils';

type AdminFeedbackFilterPillProps = {
    value: AdminFeedbackFilter;
    /** Counts for All and Unread; they show as soon as the list has loaded. */
    counts?: { all: number; unread: number };
    onChange: (filter: AdminFeedbackFilter) => void;
};

/** Segmented pill for the list filter, styled like the language switcher. */
export const AdminFeedbackFilterPill = ({ value, counts, onChange }: AdminFeedbackFilterPillProps) => (
    <div
        role='group'
        aria-label='Filter feedback'
        className='inline-flex h-9 items-center gap-0.5 self-start rounded-full border border-border bg-secondary p-[3px]'
    >
        {ADMIN_FEEDBACK_FILTERS.map(({ value: option, label }) => {
            const isSelected = option === value;
            const text = counts && option === 'all' ? `All · ${counts.all}` : counts && option === 'unread' ? `Unread · ${counts.unread}` : label;

            return (
                <button
                    key={option}
                    type='button'
                    aria-pressed={isSelected}
                    onClick={() => onChange(option)}
                    className={cn(
                        'h-7 rounded-full border px-2.5 text-[13px] font-semibold whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                        isSelected
                            ? 'border-border bg-card text-foreground shadow-footer-pill'
                            : 'border-transparent text-muted-foreground hover:text-foreground',
                    )}
                >
                    {text}
                </button>
            );
        })}
    </div>
);
