import type { ReactNode } from 'react';

type AdminFeedbackReplyBoxProps = {
    /** Shown on the right of the "Reply" heading, e.g. "to <email>" or "sent <date> to <email>". */
    meta: string;
    children: ReactNode;
};

/** The reply panel, shared by the reply form and by a reply already sent, so both read the same. */
export const AdminFeedbackReplyBox = ({ meta, children }: AdminFeedbackReplyBoxProps) => (
    <div className='flex flex-col gap-3.5 rounded-[14px] border border-border bg-admin-reply-surface px-5 py-[18px]'>
        <div className='flex items-baseline justify-between gap-3'>
            <h3 className='text-[15px] font-semibold'>Reply</h3>
            <p className='min-w-0 text-right text-[13px] break-words text-muted-foreground'>{meta}</p>
        </div>
        {children}
    </div>
);
