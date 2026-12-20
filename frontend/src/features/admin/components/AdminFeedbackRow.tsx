import type { AdminFeedback } from '@remindme/contracts/feedback';

import { Button } from '@/components/ui/button';
import { AdminFeedbackTypeChip } from '@/features/admin/components/AdminFeedbackTypeChip';
import { formatRelativeTime } from '@/features/admin/utils/relative-time';

type AdminFeedbackRowProps = {
    feedback: AdminFeedback;
    onOpen: (id: string) => void;
};

export const AdminFeedbackRow = ({ feedback, onOpen }: AdminFeedbackRowProps) => {
    const isUnread = feedback.readAt === null;

    return (
        <li className='flex items-center gap-4 border-t border-border py-4 first:border-t-0'>
            <div className='flex min-w-0 flex-1 flex-col gap-1.5'>
                <div className='flex min-w-0 items-center gap-2.5'>
                    <AdminFeedbackTypeChip type={feedback.type} />
                    <span className='truncate font-semibold'>{feedback.title}</span>
                </div>
                <p className='text-sm text-muted-foreground'>
                    {feedback.email} · {formatRelativeTime(feedback.createdAt)}
                </p>
            </div>
            <div className='flex shrink-0 items-center gap-2.5'>
                {isUnread ? <span className='rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground'>New</span> : null}
                <Button variant='outline' size='sm' onClick={() => onOpen(feedback.id)}>
                    Open
                </Button>
            </div>
        </li>
    );
};
