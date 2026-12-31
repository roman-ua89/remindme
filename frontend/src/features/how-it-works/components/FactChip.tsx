import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

type FactChipProps = {
    /** `strong` is the main fact (foreground text), `muted` a plain one, `success` a fact about Memorized. */
    tone: 'muted' | 'strong' | 'success';
    children: ReactNode;
};

const toneClassName: Record<FactChipProps['tone'], string> = {
    muted: 'bg-muted text-muted-foreground',
    strong: 'bg-muted text-foreground',
    success: 'bg-success text-success-foreground',
};

/**
 * A small rounded fact under a picture. It is 26px high, and it wraps onto more lines when its text is long. The children sit
 * in one inner span, so the text and the inline ▶ keep the spaces between them (a flex container would drop them).
 */
export const FactChip = ({ tone, children }: FactChipProps) => (
    <span
        className={cn(
            'inline-flex min-h-[26px] max-w-full items-center rounded-[8px] px-2.5 py-1 text-xs leading-[1.35] font-semibold',
            toneClassName[tone],
        )}
    >
        <span>{children}</span>
    </span>
);
