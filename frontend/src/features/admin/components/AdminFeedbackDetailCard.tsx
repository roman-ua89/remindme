import { Link } from '@tanstack/react-router';
import { format } from 'date-fns';
import { ChevronLeft } from 'lucide-react';
import { Fragment } from 'react';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { AdminFeedbackReplyBox } from '@/features/admin/components/AdminFeedbackReplyBox';
import { AdminFeedbackReplyForm } from '@/features/admin/components/AdminFeedbackReplyForm';
import { AdminFeedbackTypeChip } from '@/features/admin/components/AdminFeedbackTypeChip';
import { useAdminFeedback } from '@/features/admin/queries/use-admin-feedback';
import { useSetAdminFeedbackRead } from '@/features/admin/queries/use-set-admin-feedback-read';
import type { AdminFeedbackSearch } from '@/features/admin/schemas';
import { getAttachedParts } from '@/features/admin/utils/feedback-message';
import { formatRelativeTime } from '@/features/admin/utils/relative-time';

type AdminFeedbackDetailCardProps = {
    feedbackId: string;
    /** The list's filter and page, so "All feedback" returns to the same place. */
    search: AdminFeedbackSearch;
};

const DATE_FORMAT = 'd MMM yyyy, HH:mm';

/** The open state: the whole message with what the app attached, then the reply (or the reply already sent). */
export const AdminFeedbackDetailCard = ({ feedbackId, search }: AdminFeedbackDetailCardProps) => {
    const { data: feedback, isPending, isError } = useAdminFeedback(feedbackId);
    const { mutate: setRead, isPending: isSettingRead } = useSetAdminFeedbackRead();
    const attached = feedback ? getAttachedParts(feedback) : [];

    return (
        <section
            aria-labelledby='admin-feedback-detail-title'
            className='flex flex-col gap-[18px] rounded-xl border border-border bg-card px-[26px] py-6'
        >
            <div className='flex flex-col gap-1'>
                <h2 id='admin-feedback-detail-title' className='font-heading text-xl font-medium'>
                    Feedback
                </h2>
                <p className='text-sm leading-normal text-muted-foreground'>Messages from the “Send feedback” form.</p>
            </div>

            <Link
                to='/account/admin/feedback'
                search={search}
                className='flex items-center gap-1.5 self-start text-sm font-semibold text-primary-hover hover:underline'
            >
                <ChevronLeft aria-hidden='true' className='size-4' />
                All feedback
            </Link>

            {isPending ? (
                <div className='flex h-[220px] items-center justify-center'>
                    <Spinner />
                </div>
            ) : isError ? (
                <div className='flex h-[220px] items-center justify-center text-sm text-muted-foreground'>Could not load this message.</div>
            ) : (
                <>
                    <article className='flex flex-col gap-3.5 rounded-[14px] border border-border bg-white px-5 py-[18px]'>
                        <div className='flex items-start justify-between gap-4'>
                            <div className='flex min-w-0 items-start gap-3'>
                                <AdminFeedbackTypeChip type={feedback.type} className='h-6 min-w-[52px] justify-center px-2.5' />
                                <div className='flex min-w-0 flex-col gap-0.5'>
                                    <h3 className='text-[17px] font-semibold break-words'>{feedback.title}</h3>
                                    <p className='text-[13px] text-muted-foreground'>
                                        {feedback.email} · {format(new Date(feedback.createdAt), DATE_FORMAT)} ·{' '}
                                        {formatRelativeTime(feedback.createdAt)}
                                    </p>
                                </div>
                            </div>
                            <Button
                                variant='outline'
                                size='sm'
                                className='h-9 shrink-0 px-3.5'
                                disabled={isSettingRead}
                                onClick={() => setRead({ id: feedback.id, read: feedback.readAt === null })}
                            >
                                {feedback.readAt === null ? 'Mark as read' : 'Mark as unread'}
                            </Button>
                        </div>

                        <p className='text-[15px] leading-[1.6] break-words whitespace-pre-wrap'>{feedback.message}</p>

                        {attached.length > 0 ? (
                            <p className='rounded-md bg-secondary px-3 py-2.5 text-[13px] break-words text-muted-foreground'>
                                Attached automatically:{' '}
                                {attached.map((part, index) => (
                                    <Fragment key={part.label ?? 'browser'}>
                                        {index > 0 ? ' · ' : null}
                                        {part.label ? `${part.label} ` : null}
                                        {part.label === 'page' || part.label === 'version' ? (
                                            <strong className='font-semibold'>{part.value}</strong>
                                        ) : (
                                            part.value
                                        )}
                                    </Fragment>
                                ))}
                            </p>
                        ) : null}
                    </article>

                    {feedback.reply ? (
                        <AdminFeedbackReplyBox meta={`Sent: ${format(new Date(feedback.reply.repliedAt), DATE_FORMAT)} to ${feedback.email}`}>
                            <div className='flex flex-col gap-2'>
                                <p className='font-semibold break-words'>{feedback.reply.title}</p>
                                <p className='text-[15px] leading-[1.5] break-words whitespace-pre-wrap'>{feedback.reply.message}</p>
                            </div>
                        </AdminFeedbackReplyBox>
                    ) : (
                        <AdminFeedbackReplyForm key={feedback.id} feedback={feedback} />
                    )}
                </>
            )}
        </section>
    );
};
