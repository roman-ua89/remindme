import { zodResolver } from '@hookform/resolvers/zod';
import { FEEDBACK_MESSAGE_MAX_LENGTH, canSendFeedback } from '@remindme/contracts/feedback';
import type { AdminFeedback } from '@remindme/contracts/feedback';
import { Send } from 'lucide-react';
import { Controller, useForm, useWatch } from 'react-hook-form';

import { FieldError } from '@/components/shared/FieldError';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { AdminFeedbackReplyBox } from '@/features/admin/components/AdminFeedbackReplyBox';
import { useReplyToAdminFeedback } from '@/features/admin/queries/use-reply-to-admin-feedback';
import { replyFormSchema } from '@/features/admin/schemas';
import type { ReplyFormValues } from '@/features/admin/schemas';
import { getReplyTitle } from '@/features/admin/utils/feedback-message';

type AdminFeedbackReplyFormProps = {
    feedback: AdminFeedback;
};

/** The reply to an unanswered message. Mounted per message, so the prefilled title follows the message opened. */
export const AdminFeedbackReplyForm = ({ feedback }: AdminFeedbackReplyFormProps) => {
    const { mutate: sendReply, isPending } = useReplyToAdminFeedback(feedback.id);

    const form = useForm<ReplyFormValues>({
        resolver: zodResolver(replyFormSchema),
        defaultValues: { title: getReplyTitle(feedback.title), message: '' },
    });
    const { control, handleSubmit } = form;
    const [title, message] = useWatch({ control, name: ['title', 'message'] });
    const messageLength = message.length;
    const canSend = canSendFeedback(title, message);

    return (
        <AdminFeedbackReplyBox meta={`To: ${feedback.email}`}>
            <form noValidate className='flex flex-col gap-3.5' onSubmit={handleSubmit((values) => sendReply(values))}>
                <Controller
                    control={control}
                    name='title'
                    render={({ field, fieldState }) => (
                        <div className='grid gap-1.5'>
                            <Label htmlFor='admin-reply-title' className='font-semibold'>
                                Title
                            </Label>
                            <Input
                                id='admin-reply-title'
                                className='bg-white text-[15px] md:text-[15px]'
                                aria-invalid={fieldState.invalid}
                                {...field}
                            />
                            <FieldError message={fieldState.error?.message} />
                        </div>
                    )}
                />

                <Controller
                    control={control}
                    name='message'
                    render={({ field, fieldState }) => (
                        <div className='grid gap-1.5'>
                            <Label htmlFor='admin-reply-message' className='font-semibold'>
                                Message
                            </Label>
                            <Textarea
                                id='admin-reply-message'
                                rows={5}
                                className='min-h-[138px] bg-white px-3.5 py-3 text-[15px] leading-[1.5] md:text-[15px]'
                                aria-invalid={fieldState.invalid}
                                {...field}
                            />
                            <div className='flex items-start justify-between gap-3'>
                                <FieldError message={fieldState.error?.message} />
                                <span className='ml-auto text-[13px] text-muted-foreground tabular-nums'>
                                    {messageLength} / {FEEDBACK_MESSAGE_MAX_LENGTH}
                                </span>
                            </div>
                        </div>
                    )}
                />

                <div className='flex flex-wrap items-center justify-between gap-3'>
                    <p className='text-[13px] text-muted-foreground'>Sent by email from RemindMe.</p>
                    <Button
                        type='submit'
                        variant='positive'
                        className='text-[15px] disabled:cursor-default disabled:text-positive-foreground'
                        disabled={isPending || !canSend}
                    >
                        <Send />
                        Send reply
                    </Button>
                </div>
            </form>
        </AdminFeedbackReplyBox>
    );
};
