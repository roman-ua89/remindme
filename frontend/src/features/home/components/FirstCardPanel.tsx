import { Link, useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { ExampleCard } from '@/features/home/components/ExampleCard';

/** Home until the user has ever created a card: what a card is, the way to the first one, and an example to try. */
export const FirstCardPanel = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    return (
        <section
            aria-labelledby='first-card-title'
            className='grid items-center gap-8 rounded-2xl border border-border bg-card p-8 lg:grid-cols-[1fr_420px]'
        >
            <div className='flex flex-col gap-4'>
                <h2 id='first-card-title' className='font-heading text-[30px] leading-[1.2] font-medium text-foreground'>
                    {t('home.firstCard.title')}
                </h2>
                <p className='text-[17px] leading-[1.6] text-muted-foreground'>{t('home.firstCard.text')}</p>
                <div className='mt-1.5 flex flex-col items-start gap-3'>
                    <Button size='lg' className='h-14 px-7 text-lg' onClick={() => navigate({ to: '/cards/new' })}>
                        {t('home.firstCard.create')}
                    </Button>
                    <Link
                        to='/categories'
                        className='rounded-sm text-[15px] font-semibold text-primary-hover underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50'
                    >
                        {t('home.firstCard.startWithCategory')}
                    </Link>
                </div>
            </div>

            <ExampleCard className='justify-self-center' />
        </section>
    );
};
