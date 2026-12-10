import step1Image from '@/assets/onboarding/step-1.png';
import step2Image from '@/assets/onboarding/step-2.png';
import step3Image from '@/assets/onboarding/step-3.png';
import step4Image from '@/assets/onboarding/step-4.png';
import { cn } from '@/lib/utils';

type Step = {
    title: string;
    text: string;
    image: string;
    alt: string;
    /** Number badge colours, borrowed from the block palette. */
    badgeClassName: string;
};

const STEPS: Step[] = [
    {
        title: 'Organize what you know',
        text: 'Make categories and topics, like English › Verbs. Each topic holds your cards.',
        image: step1Image,
        alt: 'The Verbs topic in the English category, listing four verb cards with their revision counts.',
        badgeClassName: 'bg-block-link-soft text-block-link',
    },
    {
        title: 'Build your cards',
        text: 'Give a card a title and stack blocks: text, code, lists and links. Shape it the way you remember best.',
        image: step2Image,
        alt: 'The card constructor with text and list blocks, and an Add a block panel offering Text, Code, List and Link.',
        badgeClassName: 'bg-block-code-soft text-block-code',
    },
    {
        title: 'Revise a few minutes a day',
        text: 'Press Play. Cards come in short packs, least-revised first. Mark each Done or Skip.',
        image: step3Image,
        alt: 'The Player showing one card with Skip and Done buttons below it.',
        badgeClassName: 'bg-block-list-soft text-block-list',
    },
    {
        title: 'Watch your tree grow',
        text: 'Every day you revise earns drops. Your tree grows from a sprout to an apple tree.',
        image: step4Image,
        alt: 'The tree card with 9 drops, above the growth stages from a sprout on day 1 to an apple tree on day 15.',
        badgeClassName: 'bg-block-image-soft text-block-image',
    },
];

/** Guest Home "How it works": four steps, each tile zooms on hover or keyboard focus. */
export const HowItWorks = () => {
    return (
        <section id='how-it-works' aria-labelledby='how-it-works-title' className='mt-16 flex w-full flex-col gap-7'>
            <div className='flex flex-col items-center gap-2 text-center'>
                <p className='text-[13px] font-semibold tracking-[0.12em] text-primary-hover uppercase'>How it works</p>
                <h2 id='how-it-works-title' className='font-heading text-[34px] font-medium tracking-[-0.01em] text-foreground'>
                    Four steps to remember more
                </h2>
                <p className='max-w-[620px] text-[17px] leading-[1.6] text-muted-foreground'>From your first card to a growing tree.</p>
            </div>

            <ol className='grid list-none grid-cols-4 gap-3 text-left'>
                {STEPS.map((step, index) => (
                    <li
                        key={step.title}
                        tabIndex={0}
                        className={cn(
                            'relative z-[1] flex cursor-zoom-in flex-col gap-3.5 rounded-[20px] border border-border bg-card p-3.5 outline-none',
                            'origin-top transition-[transform,box-shadow] duration-[220ms] ease-out first:origin-top-left last:origin-top-right motion-reduce:transition-none',
                            'hover:z-[5] hover:scale-[1.4] hover:shadow-[0_24px_48px_rgba(46,38,32,0.18)]',
                            'focus-visible:z-[5] focus-visible:scale-[1.4] focus-visible:shadow-[0_24px_48px_rgba(46,38,32,0.18)]',
                        )}
                    >
                        <img
                            src={step.image}
                            alt={step.alt}
                            width={520}
                            height={330}
                            loading={index === 0 ? 'eager' : 'lazy'}
                            className='aspect-[52/33] w-full rounded-[6px] shadow-[0_4px_12px_rgba(46,38,32,0.10)]'
                        />
                        <div className='flex items-start gap-2.5'>
                            <span
                                aria-hidden='true'
                                className={cn(
                                    'inline-flex size-7 flex-none items-center justify-center rounded-full text-[13px] font-semibold',
                                    step.badgeClassName,
                                )}
                            >
                                {index + 1}
                            </span>
                            <div className='flex flex-col gap-1'>
                                <h3 className='text-base font-semibold text-foreground'>{step.title}</h3>
                                <p className='text-sm leading-[1.5] text-muted-foreground'>{step.text}</p>
                            </div>
                        </div>
                    </li>
                ))}
            </ol>
        </section>
    );
};
