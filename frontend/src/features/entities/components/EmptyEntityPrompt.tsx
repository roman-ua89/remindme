import { FileTextIcon } from 'lucide-react';

import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { AddEntityButton } from '@/features/entities/components/AddEntityButton';
import { cn } from '@/lib/utils';

type EmptyEntityPromptProps = {
    categoryId: string;
    topicId: string;
    isHighlighted?: boolean;
};

export const EmptyEntityPrompt = ({ categoryId, topicId, isHighlighted = false }: EmptyEntityPromptProps) => {
    return (
        <Empty className='rounded-2xl border bg-card'>
            <EmptyHeader>
                <EmptyMedia variant='icon'>
                    <FileTextIcon />
                </EmptyMedia>
                <EmptyTitle>No entities yet</EmptyTitle>
            </EmptyHeader>
            <EmptyContent>
                <span className={cn('inline-flex rounded-full', isHighlighted && 'onboarding-ring')}>
                    <AddEntityButton categoryId={categoryId} topicId={topicId} />
                </span>
            </EmptyContent>
        </Empty>
    );
};
