import type { ReactNode } from 'react';

type PictureSectionProps = {
    number: number;
    /** The id of the heading, which labels the section. */
    titleId: string;
    title: string;
    text: ReactNode;
    children: ReactNode;
};

/** One of the five numbered sections: the number badge, the heading, one line of text, then the picture in a card. */
export const PictureSection = ({ number, titleId, title, text, children }: PictureSectionProps) => (
    <section aria-labelledby={titleId} className='flex flex-col gap-5.5'>
        <div className='flex items-start gap-4'>
            <span
                aria-hidden='true'
                className='flex size-9 flex-none items-center justify-center rounded-full bg-primary-soft text-[15px] font-semibold text-primary-hover'
            >
                {number}
            </span>
            <div className='flex flex-col gap-1.5'>
                <h2 id={titleId} className='font-heading text-[32px] leading-[1.2] font-medium text-foreground'>
                    {title}
                </h2>
                <p className='max-w-[620px] text-base leading-[1.55] text-muted-foreground'>{text}</p>
            </div>
        </div>
        <div className='rounded-3xl border border-border bg-card p-7'>{children}</div>
    </section>
);
