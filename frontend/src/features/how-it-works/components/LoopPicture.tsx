import { ArrowRight, Eye } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { TreeIllustration } from '@/components/brand/TreeIllustration';
import { MemoryChip } from '@/features/entities/components/MemoryChip';

const STEP_KEYS = ['make', 'recall', 'stick'] as const;

/** The arrow in the gap before steps 2 and 3, centred on the picture row. Decorative: the steps are read in order. */
const StepArrow = () => (
    <svg width='40' height='24' viewBox='0 0 40 24' aria-hidden='true' className='absolute top-1/2 -left-11 -translate-y-1/2'>
        <path d='M2 12h32M26 4l8 8-8 8' fill='none' strokeWidth='2.5' strokeLinecap='round' strokeLinejoin='round' className='stroke-how-arrow' />
    </svg>
);

/** Step 1: a card being made, with its term and its definition or fact. */
const MakePicture = () => {
    const { t } = useTranslation();

    return (
        <div className='flex w-full max-w-[260px] flex-col gap-2 rounded-lg border border-border bg-white px-4 py-3.5 text-left shadow-tile-hover'>
            <span className='text-[11px] text-muted-foreground'>{t('howItWorks.loop.path')}</span>
            <div className='font-heading text-[17px] leading-[1.2] text-foreground'>
                <div className='rounded-[8px] border border-input px-2 py-1 text-sm'>{t('howItWorks.names.act')}</div>
            </div>
            <span className='text-[10px] font-semibold tracking-[0.06em] text-muted-foreground uppercase'>
                {t('entities.content.definitionHeading')}
            </span>
            <div className='rounded-[8px] border border-input px-2 py-1.5 text-xs leading-[1.4] text-about-prose'>{t('howItWorks.loop.answer')}</div>
        </div>
    );
};

/** Step 2: only the term, a dashed panel asking for the recall, and the Show answer button drawn as a span. */
const RecallPicture = () => {
    const { t } = useTranslation();

    return (
        <div className='flex w-full max-w-[260px] flex-col gap-2.5 rounded-lg border border-border bg-white px-3 py-3.5 text-left shadow-tile-hover lg:px-4'>
            <span className='text-[11px] text-muted-foreground'>{t('howItWorks.loop.path')}</span>
            <span className='font-heading text-[17px] leading-[1.2] text-foreground'>{t('howItWorks.names.act')}</span>
            <div className='flex flex-col items-center gap-2.5 rounded-[10px] border-[1.5px] border-dashed border-info-border bg-recall-panel px-2 py-3 text-center lg:p-3'>
                <span className='text-xs text-about-prose'>{t('home.example.recallHint')}</span>
                <span className='inline-flex h-7 items-center gap-1.5 rounded-full bg-reveal px-3 text-[11px] font-semibold whitespace-nowrap text-reveal-foreground lg:text-xs'>
                    <Eye aria-hidden='true' className='hidden size-4.5 lg:block' />
                    {t('player.recall.showAnswer')}
                </span>
            </div>
        </div>
    );
};

/** Step 3: the stage 4 tree over a card going from Learning to Memorized. */
const StickPicture = () => (
    <div className='flex flex-col items-center gap-2.5'>
        <div aria-hidden='true'>
            <TreeIllustration stage={4} className='size-[120px]' />
        </div>
        <div className='flex flex-col items-center gap-1 lg:flex-row lg:gap-2'>
            <MemoryChip state='learning' step={2} />
            <ArrowRight aria-hidden='true' className='size-3.5 rotate-90 text-how-arrow lg:size-4 lg:rotate-0' />
            <MemoryChip state='memorized' step={0} />
        </div>
    </div>
);

const STEP_PICTURES: Record<(typeof STEP_KEYS)[number], ReactNode> = {
    make: <MakePicture />,
    recall: <RecallPicture />,
    stick: <StickPicture />,
};

/**
 * Three equal steps in a row, 48px apart. The steps share their rows (subgrid), so the titles and texts line up whatever
 * the height of the pictures. Each picture area is at least 200px high, and the arrows are centred on it.
 */
export const LoopPicture = () => {
    const { t } = useTranslation();

    return (
        <ol className='grid grid-cols-3 gap-x-12'>
            {STEP_KEYS.map((key, index) => (
                <li key={key} className='row-span-3 grid grid-rows-subgrid justify-items-center gap-3.5 text-center'>
                    <div className='relative flex min-h-[200px] w-full items-center justify-center'>
                        {index > 0 ? <StepArrow /> : null}
                        {STEP_PICTURES[key]}
                    </div>
                    <h3 className='font-heading text-[17px] font-semibold text-foreground'>{t(`howItWorks.loop.steps.${key}.title`)}</h3>
                    <p className='max-w-[240px] text-sm leading-[1.55] text-muted-foreground'>{t(`howItWorks.loop.steps.${key}.text`)}</p>
                </li>
            ))}
        </ol>
    );
};
