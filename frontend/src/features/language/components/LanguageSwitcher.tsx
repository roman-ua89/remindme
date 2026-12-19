import { useLayoutEffect, useRef, useState } from 'react';
import type { ComponentType, KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';

import type { Language } from '@remindme/contracts/auth';

import { useLanguage } from '@/features/language/hooks/use-language';
import { cn } from '@/lib/utils';

/** Ukrainian flag: two stripes. */
const UkraineFlag = () => (
    <svg viewBox='0 0 3 2' preserveAspectRatio='none' aria-hidden='true' className='absolute inset-0 size-full'>
        <rect width='3' height='1' fill='#0057B7' />
        <rect y='1' width='3' height='1' fill='#FFD700' />
    </svg>
);

/** Union Jack. */
const UnitedKingdomFlag = () => (
    <svg viewBox='0 0 60 30' preserveAspectRatio='xMidYMid slice' aria-hidden='true' className='absolute inset-0 size-full'>
        <clipPath id='language-switcher-uk-clip'>
            <path d='M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z' />
        </clipPath>
        <rect width='60' height='30' fill='#012169' />
        <path d='M0,0 L60,30 M60,0 L0,30' stroke='#FFFFFF' strokeWidth='6' />
        <path d='M0,0 L60,30 M60,0 L0,30' clipPath='url(#language-switcher-uk-clip)' stroke='#C8102E' strokeWidth='4' />
        <path d='M30,0 v30 M0,15 h60' stroke='#FFFFFF' strokeWidth='10' />
        <path d='M30,0 v30 M0,15 h60' stroke='#C8102E' strokeWidth='6' />
    </svg>
);

const OPTIONS: Array<{ value: Language; label: string; Flag: ComponentType }> = [
    { value: 'uk', label: 'UA', Flag: UkraineFlag },
    { value: 'en', label: 'ENG', Flag: UnitedKingdomFlag },
];

/** Arrow keys move the selection (and the focus) between the options, wrapping at the ends. */
const ARROW_STEPS: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/** Where the sliding chip sits: the selected option's offset and width inside the group, in px. */
type Thumb = { left: number; width: number };

/** Language choice in the header: a pill radio group with a flag per option, and a chip that slides to the selected one. */
export const LanguageSwitcher = () => {
    const { t } = useTranslation();
    const { language, setLanguage } = useLanguage();
    const groupRef = useRef<HTMLDivElement>(null);
    const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
    const [thumb, setThumb] = useState<Thumb | null>(null);
    const selectedIndex = OPTIONS.findIndex(({ value }) => value === language);

    // Places the chip behind the selected option before paint. The chip is only mounted once it has a position, so its first
    // placement does not slide in from 0; later selection changes and resizes animate.
    useLayoutEffect(() => {
        const measure = () => {
            const option = optionRefs.current[selectedIndex];
            const next = option ? { left: option.offsetLeft, width: option.offsetWidth } : null;
            setThumb((previous) => (previous && next && previous.left === next.left && previous.width === next.width ? previous : next));
        };

        measure();
        const observer = new ResizeObserver(measure);
        if (groupRef.current) observer.observe(groupRef.current);
        optionRefs.current.forEach((option) => {
            if (option) observer.observe(option);
        });
        return () => observer.disconnect();
    }, [selectedIndex]);

    const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
        const step = ARROW_STEPS[event.key];
        if (!step) return;

        event.preventDefault();
        const nextIndex = (index + step + OPTIONS.length) % OPTIONS.length;
        setLanguage(OPTIONS[nextIndex].value);
        optionRefs.current[nextIndex]?.focus();
    };

    return (
        <div
            ref={groupRef}
            role='radiogroup'
            aria-label={t('language.label')}
            className='relative inline-flex h-9 items-center gap-0.5 rounded-full border border-border bg-secondary p-[3px]'
        >
            {thumb && (
                <span
                    aria-hidden='true'
                    className='pointer-events-none absolute inset-y-[3px] left-0 rounded-full border border-border bg-card shadow-[0_1px_3px_rgb(46_38_32/0.12)] transition-[transform,width] duration-200 ease-out motion-reduce:transition-none'
                    style={{ width: thumb.width, transform: `translateX(${thumb.left}px)` }}
                />
            )}
            {OPTIONS.map(({ value, label, Flag }, index) => {
                const isSelected = value === language;

                return (
                    <button
                        key={value}
                        ref={(element) => {
                            optionRefs.current[index] = element;
                        }}
                        type='button'
                        role='radio'
                        aria-checked={isSelected}
                        tabIndex={isSelected ? 0 : -1}
                        onClick={() => setLanguage(value)}
                        onKeyDown={(event) => handleKeyDown(event, index)}
                        className={cn(
                            'relative inline-flex h-7 min-w-11 items-center justify-center gap-1.5 rounded-full border border-transparent px-2.5 text-[13px] font-semibold outline-none transition-colors duration-200 ease-out motion-reduce:transition-none focus-visible:ring-3 focus-visible:ring-ring/50',
                            isSelected ? 'text-foreground' : 'text-muted-foreground',
                        )}
                    >
                        <span
                            className={cn(
                                'relative inline-block size-3.5 overflow-hidden rounded-full ring-1 ring-foreground/15 transition-[filter,opacity] duration-200 ease-out motion-reduce:transition-none',
                                !isSelected && 'grayscale opacity-[0.45]',
                            )}
                        >
                            <Flag />
                        </span>
                        <span className='relative'>{label}</span>
                    </button>
                );
            })}
        </div>
    );
};
