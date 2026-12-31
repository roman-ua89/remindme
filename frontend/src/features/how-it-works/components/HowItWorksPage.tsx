import { Link, useNavigate } from '@tanstack/react-router';
import { Trans, useTranslation } from 'react-i18next';

import { AppHeader } from '@/components/layout/AppHeader';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { useCurrentUser } from '@/features/auth/queries/use-current-user';
import { LoopPicture } from '@/features/how-it-works/components/LoopPicture';
import { PackPicture } from '@/features/how-it-works/components/PackPicture';
import { PictureSection } from '@/features/how-it-works/components/PictureSection';
import { PlayGlyph } from '@/features/how-it-works/components/PlayGlyph';
import { ScopePicture } from '@/features/how-it-works/components/ScopePicture';
import { TimelinePicture } from '@/features/how-it-works/components/TimelinePicture';
import { TreePicture } from '@/features/how-it-works/components/TreePicture';

/**
 * The closing block: a guest is invited to create an account, a signed-in user to open their categories.
 * The page only renders it once the current user has loaded.
 */
const LastBlock = ({ isGuest }: { isGuest: boolean }) => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const onClick = () => {
        if (isGuest) {
            navigate({ to: '/', search: { auth: 'register' } });
            return;
        }
        navigate({ to: '/categories' });
    };

    return (
        <section
            aria-labelledby='how-cta-title'
            className='flex items-center justify-between gap-6 rounded-[28px] bg-foreground px-10 py-9 text-card'
        >
            <div className='flex flex-col gap-2'>
                <h2 id='how-cta-title' className='font-heading text-[30px] font-medium'>
                    {t(isGuest ? 'howItWorks.cta.guestTitle' : 'howItWorks.cta.userTitle')}
                </h2>
                <p className='text-base text-card/80'>{t('howItWorks.cta.text')}</p>
            </div>
            <Button size='lg' className='h-13 flex-none bg-card px-6.5 text-[17px] text-foreground hover:bg-muted' onClick={onClick}>
                {t(isGuest ? 'home.guest.createAccount' : 'home.tree.openCategories')}
            </Button>
        </section>
    );
};

/** The public How it works page: the app in five pictures, then a closing block. Open to guests and signed-in users. */
export const HowItWorksPage = () => {
    const { t } = useTranslation();
    const { data: user, isPending } = useCurrentUser();

    return (
        <>
            <AppHeader />
            <main className='mx-auto flex w-full max-w-[1024px] flex-col gap-16 px-6 pt-8 pb-18'>
                <div className='flex max-w-[720px] flex-col gap-3'>
                    <Breadcrumb>
                        <BreadcrumbList>
                            <BreadcrumbItem>
                                <BreadcrumbLink render={<Link to='/' />}>{t('common.breadcrumb.home')}</BreadcrumbLink>
                            </BreadcrumbItem>
                            <BreadcrumbSeparator />
                            <BreadcrumbItem>
                                <BreadcrumbPage>{t('common.footer.howItWorks')}</BreadcrumbPage>
                            </BreadcrumbItem>
                        </BreadcrumbList>
                    </Breadcrumb>
                    <h1 className='font-heading text-[48px] leading-[1.08] font-medium tracking-[-0.02em] text-balance text-foreground'>
                        {t('howItWorks.title')}
                    </h1>
                    <p className='text-lg leading-[1.55] text-muted-foreground'>{t('howItWorks.intro')}</p>
                </div>

                <PictureSection number={1} titleId='how-loop-title' title={t('howItWorks.loop.title')} text={t('howItWorks.loop.text')}>
                    <LoopPicture />
                </PictureSection>

                <PictureSection
                    number={2}
                    titleId='how-scope-title'
                    title={t('howItWorks.scope.title')}
                    text={<Trans i18nKey='howItWorks.scope.text' components={{ play: <PlayGlyph /> }} />}
                >
                    <ScopePicture />
                </PictureSection>

                <PictureSection number={3} titleId='how-pack-title' title={t('howItWorks.pack.title')} text={t('howItWorks.pack.text')}>
                    <PackPicture />
                </PictureSection>

                <PictureSection number={4} titleId='how-timeline-title' title={t('howItWorks.timeline.title')} text={t('howItWorks.timeline.text')}>
                    <TimelinePicture />
                </PictureSection>

                <PictureSection number={5} titleId='how-tree-title' title={t('howItWorks.tree.title')} text={t('howItWorks.tree.text')}>
                    <TreePicture />
                </PictureSection>

                {isPending ? null : <LastBlock isGuest={!user} />}
            </main>
        </>
    );
};
