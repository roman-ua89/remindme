import type { ReactNode } from 'react';

interface PlayerTipProps {
    onDismiss: () => void;
}

const Bold = ({ children }: { children: ReactNode }) => <b className='font-semibold text-foreground'>{children}</b>;

/** Tip 3: explains Done / Skip / Stop on the user's first Player visit. Same green card as Tip 2. */
export const PlayerTip = ({ onDismiss }: PlayerTipProps) => (
    <section
        aria-label='How the Player works'
        className='flex flex-col gap-3.5 rounded-[18px] border border-positive-soft-border bg-card px-5 py-4 shadow-[0_6px_18px_rgba(46,38,32,0.05)]'
    >
        <div className='flex items-center justify-between gap-4'>
            <span className='text-xs font-semibold uppercase tracking-[0.1em] text-positive-hover'>How the Player works</span>
            <button type='button' onClick={onDismiss} className='text-[13px] text-muted-foreground hover:text-foreground'>
                Got it
            </button>
        </div>

        <div className='flex items-center gap-3.5 rounded-xl bg-positive-soft px-3.5 py-3 text-[15px] leading-normal text-tip-foreground'>
            <p className='flex-1'>
                <Bold>This is the Player.</Bold> Read the card and try to recall it. Press <Bold>Done</Bold> if you remembered it, <Bold>Skip</Bold>{' '}
                if not: skipped cards come back sooner. <Bold>Stop</Bold> ends the session.
            </p>
        </div>
    </section>
);
