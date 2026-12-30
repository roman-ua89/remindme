import type { ReactNode, Ref } from 'react';

import { BlockPreviewRouter } from '@/features/entities/components/BlockPreviewRouter';
import type { EntityBlockForm } from '@/features/entities/types';
import { cn } from '@/lib/utils';

type EntityReadOnlyContentProps = {
    title: string;
    blocks: EntityBlockForm[];
    /** Optional content rendered above the title (e.g. a breadcrumb and a marker row). */
    header?: ReactNode;
    /** Optional classes merged into the title heading. */
    titleClassName?: string;
    /** Attached to the first block's wrapper, so a caller can move focus to it. */
    firstBlockRef?: Ref<HTMLDivElement>;
};

export const EntityReadOnlyContent = ({ title, blocks, header, titleClassName, firstBlockRef }: EntityReadOnlyContentProps) => {
    return (
        <div className='flex flex-col gap-6'>
            <div className='flex flex-col gap-3'>
                {header}
                <h2 className={cn('font-heading text-2xl font-semibold tracking-tight', titleClassName)}>{title}</h2>
            </div>

            {blocks.length > 0 ? (
                <div className='flex flex-col gap-4'>
                    {blocks.map((block, index) => {
                        const isFocusTarget = index === 0 && firstBlockRef !== undefined;
                        return (
                            <div
                                key={block.clientId}
                                ref={isFocusTarget ? firstBlockRef : undefined}
                                tabIndex={isFocusTarget ? -1 : undefined}
                                className='outline-none'
                            >
                                <BlockPreviewRouter block={block} />
                            </div>
                        );
                    })}
                </div>
            ) : null}
        </div>
    );
};
