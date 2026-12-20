import { useRef } from 'react';
import type { KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { feedbackTypeSchema } from '@remindme/contracts/feedback';
import type { FeedbackType } from '@remindme/contracts/feedback';

import { cn } from '@/lib/utils';

const TYPES = feedbackTypeSchema.options;

/** Arrow keys move the selection (and the focus) between the options, wrapping at the ends. */
const ARROW_STEPS: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

type FeedbackTypeSwitchProps = {
    value: FeedbackType;
    onChange: (value: FeedbackType) => void;
};

/** Idea, Bug or Other as a pill radio group, styled like the header's language switcher. */
export const FeedbackTypeSwitch = ({ value, onChange }: FeedbackTypeSwitchProps) => {
    const { t } = useTranslation();
    const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

    const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
        const step = ARROW_STEPS[event.key];
        if (!step) return;

        event.preventDefault();
        const nextIndex = (index + step + TYPES.length) % TYPES.length;
        onChange(TYPES[nextIndex]);
        optionRefs.current[nextIndex]?.focus();
    };

    return (
        <fieldset className='grid gap-2'>
            <legend className='mb-2.5 text-sm leading-none font-medium'>{t('feedback.typeLegend')}</legend>
            <div role='radiogroup' className='inline-flex h-9 w-fit items-center gap-0.5 rounded-full border border-border bg-secondary p-[3px]'>
                {TYPES.map((type, index) => {
                    const isSelected = type === value;

                    return (
                        <button
                            key={type}
                            ref={(element) => {
                                optionRefs.current[index] = element;
                            }}
                            type='button'
                            role='radio'
                            aria-checked={isSelected}
                            tabIndex={isSelected ? 0 : -1}
                            onClick={() => onChange(type)}
                            onKeyDown={(event) => handleKeyDown(event, index)}
                            className={cn(
                                'inline-flex h-7 min-w-16 items-center justify-center rounded-full border px-3 text-[13px] font-semibold outline-none transition-colors duration-200 ease-out motion-reduce:transition-none focus-visible:ring-3 focus-visible:ring-ring/50',
                                isSelected
                                    ? 'border-border bg-card text-foreground shadow-[0_1px_3px_rgb(46_38_32/0.12)]'
                                    : 'border-transparent text-muted-foreground',
                            )}
                        >
                            {t(`feedback.types.${type}`)}
                        </button>
                    );
                })}
            </div>
        </fieldset>
    );
};
