import { useEffect, useRef, useState } from 'react';
import type { Ref } from 'react';

import { EntityMarkerToggle } from '@/features/entities/components/EntityMarkerToggle';
import { EntityReadOnlyContent } from '@/features/entities/components/EntityReadOnlyContent';
import type { EntityMarker } from '@/features/entities/types';
import { toEntityFormValues } from '@/features/entities/utils/to-form-values';
import { PlayerEntityBreadcrumb } from '@/features/player/components/PlayerEntityBreadcrumb';
import { RecallPanel } from '@/features/player/components/RecallPanel';
import type { PlayerBatchItem } from '@/features/player/types';
import { openBlurredBlocks } from '@/features/player/utils/open-blurred-blocks';

type PlayerPreviewProps = {
    entity: PlayerBatchItem;
    /** The blocks stay out of the page until "Show answer"; the recall panel takes their place. */
    answerHidden: boolean;
    /** Draws the onboarding ring around "Show answer" (Tip 3). */
    isHighlighted: boolean;
    showAnswerRef: Ref<HTMLButtonElement>;
    onShowAnswer: () => void;
    onMarkerChange: (marker: EntityMarker | null) => Promise<unknown>;
};

export const PlayerPreview = ({ entity, answerHidden, isHighlighted, showAnswerRef, onShowAnswer, onMarkerChange }: PlayerPreviewProps) => {
    // Converted once: toEntityFormValues gives every block a new clientId, so converting on each render would remount the blocks.
    const [formValues] = useState(() => toEntityFormValues(entity));
    const firstBlockRef = useRef<HTMLDivElement>(null);
    const wasHiddenRef = useRef(answerHidden);

    useEffect(() => {
        // Opening the answer moves focus to the first block, so the next key works on the card.
        if (wasHiddenRef.current && !answerHidden) {
            firstBlockRef.current?.focus({ preventScroll: true });
        }
        wasHiddenRef.current = answerHidden;
    }, [answerHidden]);

    const { title, recallMode, blocks } = formValues;
    const shownBlocks = recallMode ? openBlurredBlocks(blocks) : blocks;

    return (
        <div className='mx-auto w-full max-w-[808px] rounded-2xl border border-border bg-card p-6 shadow-tile-hover'>
            <div className='mx-auto flex max-w-[760px] flex-col gap-6'>
                <EntityReadOnlyContent
                    header={
                        <div className='flex flex-wrap items-center justify-between gap-3'>
                            <PlayerEntityBreadcrumb categoryName={entity.categoryName} topicName={entity.topicName} />
                            <EntityMarkerToggle value={entity.marker} onChange={onMarkerChange} />
                        </div>
                    }
                    title={title}
                    titleClassName='text-[40px] leading-tight font-medium'
                    blocks={answerHidden ? [] : shownBlocks}
                    firstBlockRef={firstBlockRef}
                />
                {answerHidden ? <RecallPanel isHighlighted={isHighlighted} showAnswerRef={showAnswerRef} onShowAnswer={onShowAnswer} /> : null}
            </div>
        </div>
    );
};
