import { FolderOpenIcon } from 'lucide-react';

import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { AddCategoryPopover } from '@/features/categories/components/AddCategoryPopover';
import { cn } from '@/lib/utils';

type EmptyCategoryPromptProps = {
    isHighlighted?: boolean;
};

export const EmptyCategoryPrompt = ({ isHighlighted = false }: EmptyCategoryPromptProps) => {
    return (
        <Empty className='rounded-2xl border bg-card'>
            <EmptyHeader>
                <EmptyMedia variant='icon'>
                    <FolderOpenIcon />
                </EmptyMedia>
                <EmptyTitle>No categories yet</EmptyTitle>
            </EmptyHeader>
            <EmptyContent>
                <span className={cn('inline-flex rounded-full', isHighlighted && 'onboarding-ring')}>
                    <AddCategoryPopover />
                </span>
            </EmptyContent>
        </Empty>
    );
};
