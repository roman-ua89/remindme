import { BookOpenIcon } from 'lucide-react';

import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { AddTopicPopover } from '@/features/topics/components/AddTopicPopover';
import { cn } from '@/lib/utils';

type EmptyTopicPromptProps = {
    categoryId: string;
    isHighlighted?: boolean;
};

export const EmptyTopicPrompt = ({ categoryId, isHighlighted = false }: EmptyTopicPromptProps) => {
    return (
        <Empty className='rounded-2xl border bg-card'>
            <EmptyHeader>
                <EmptyMedia variant='icon'>
                    <BookOpenIcon />
                </EmptyMedia>
                <EmptyTitle>No topics yet</EmptyTitle>
            </EmptyHeader>
            <EmptyContent>
                <span className={cn('inline-flex rounded-full', isHighlighted && 'onboarding-ring')}>
                    <AddTopicPopover categoryId={categoryId} />
                </span>
            </EmptyContent>
        </Empty>
    );
};
