import type { FeedbackType } from '@remindme/contracts/feedback';

import { cn } from '@/lib/utils';

const LABELS: Record<FeedbackType, string> = {
    bug: 'Bug',
    idea: 'Idea',
    other: 'Other',
};

/** Bug uses the code block's soft purple; Idea and Other use the accent and the text tones, which pass AA as 12px text. */
const CLASSES: Record<FeedbackType, string> = {
    bug: 'bg-block-code-soft text-block-code',
    idea: 'bg-primary-soft text-primary-hover',
    other: 'bg-block-text-soft text-block-text',
};

/** `className` lets the open message size the chip up; the list keeps the default size. */
export const AdminFeedbackTypeChip = ({ type, className }: { type: FeedbackType; className?: string }) => (
    <span className={cn('inline-flex h-5 shrink-0 items-center rounded-full px-2 text-xs font-semibold', CLASSES[type], className)}>
        {LABELS[type]}
    </span>
);
