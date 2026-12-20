import { useTranslation } from 'react-i18next';

import { SproutLogo } from '@/components/brand/SproutLogo';
import { SunGlow } from '@/components/brand/SunGlow';

/**
 * Shown instead of the app on screens below 768px: a logo header, a phone illustration and a note to open the app on a wider screen.
 * A fixed layer above the UI's z-50 portals (dialogs, popovers), so nothing the app opens shows over it.
 */
export const MobilePlaceholder = () => {
    const { t } = useTranslation();

    return (
        <div className='fixed inset-0 z-[100] overflow-y-auto overscroll-contain bg-background text-foreground md:hidden'>
            <div className='relative isolate flex min-h-full flex-col'>
                <SunGlow />
                <header className='flex h-16 items-center px-5'>
                    <SproutLogo />
                </header>
                <main className='flex flex-1 flex-col items-center justify-center gap-[18px] px-6 pt-4 pb-8 text-center'>
                    <svg width='220' height='230' viewBox='0 0 220 230' role='img' aria-label={t('mobilePlaceholder.illustrationAlt')}>
                        <ellipse cx='110' cy='220' rx='80' ry='8' className='fill-tree-ground' />
                        <rect x='52' y='40' width='116' height='178' rx='20' strokeWidth='4' className='fill-card stroke-tree-outline' />
                        <rect x='62' y='58' width='96' height='140' rx='8' strokeWidth='2.5' className='fill-info stroke-tree-outline' />
                        <rect x='94' y='47' width='32' height='5' rx='2.5' className='fill-tree-outline' />
                        <rect x='98' y='205' width='24' height='5' rx='2.5' className='fill-input' />
                        <g transform='translate(33 56) scale(0.48)'>
                            <path
                                d='M160 262 C158 238 162 214 160 186'
                                fill='none'
                                strokeWidth='13'
                                strokeLinecap='round'
                                className='stroke-tree-outline'
                            />
                            <path
                                d='M160 262 C158 238 162 214 160 186'
                                fill='none'
                                strokeWidth='6'
                                strokeLinecap='round'
                                className='stroke-tree-trunk'
                            />
                            <g strokeWidth='3' strokeLinejoin='round' className='stroke-tree-outline'>
                                <g transform='translate(160 188) rotate(-90) scale(1.0)'>
                                    <path d='M0 0 C10 -15 30 -15 38 0 C30 15 10 15 0 0 Z' className='fill-tree-leaf' />
                                    <path d='M5 0 H31' fill='none' strokeWidth='2' strokeLinecap='round' className='stroke-tree-leaf-vein' />
                                </g>
                                <g transform='translate(160 190) rotate(-140) scale(0.95)'>
                                    <path d='M0 0 C10 -15 30 -15 38 0 C30 15 10 15 0 0 Z' className='fill-tree-leaf-light' />
                                    <path d='M5 0 H31' fill='none' strokeWidth='2' strokeLinecap='round' className='stroke-tree-leaf-vein' />
                                </g>
                                <g transform='translate(160 190) rotate(-40) scale(0.95)'>
                                    <path d='M0 0 C10 -15 30 -15 38 0 C30 15 10 15 0 0 Z' className='fill-tree-leaf-light' />
                                    <path d='M5 0 H31' fill='none' strokeWidth='2' strokeLinecap='round' className='stroke-tree-leaf-vein' />
                                </g>
                                <g transform='translate(159 226) rotate(-165) scale(0.85)'>
                                    <path d='M0 0 C10 -15 30 -15 38 0 C30 15 10 15 0 0 Z' className='fill-tree-leaf' />
                                    <path d='M5 0 H31' fill='none' strokeWidth='2' strokeLinecap='round' className='stroke-tree-leaf-vein' />
                                </g>
                                <g transform='translate(161 214) rotate(-15) scale(0.85)'>
                                    <path d='M0 0 C10 -15 30 -15 38 0 C30 15 10 15 0 0 Z' className='fill-tree-leaf' />
                                    <path d='M5 0 H31' fill='none' strokeWidth='2' strokeLinecap='round' className='stroke-tree-leaf-vein' />
                                </g>
                            </g>
                            <path
                                d='M98 290 C110 264 136 256 160 256 C184 256 210 264 222 290 Z'

                                strokeWidth='4'
                                strokeLinejoin='round'
                                className='fill-tree-soil stroke-tree-outline'
                            />
                            <g className='fill-tree-soil-dark'>
                                <circle cx='130' cy='276' r='3.5' />
                                <circle cx='186' cy='270' r='3' />
                                <circle cx='152' cy='282' r='2.5' />
                                <circle cx='200' cy='283' r='2.5' />
                            </g>
                            <ellipse cx='172' cy='281' rx='6' ry='3.5' className='fill-tree-pebble' />
                            <ellipse cx='117' cy='285' rx='4' ry='2.5' className='fill-tree-pebble' />
                        </g>
                        <g strokeWidth='2' strokeLinecap='round' className='stroke-tree-outline'>
                            <path d='M74 72 h22' strokeWidth='5' className='stroke-info-border' />
                            <path d='M74 84 h34' strokeWidth='5' className='stroke-info-border' />
                        </g>
                        <g transform='translate(176 70) rotate(18)'>
                            <rect x='-6' y='-24' width='12' height='40' rx='3' fill='#F2C95C' strokeWidth='2.5' className='stroke-tree-outline' />
                            <path
                                d='M-6 -24 L0 -34 L6 -24 Z'
                                fill='#F1C9A5'
                                strokeWidth='2.5'
                                strokeLinejoin='round'
                                className='stroke-tree-outline'
                            />
                            <path d='M-2 -30 L0 -34 L2 -30 Z' className='fill-tree-outline' />
                            <rect x='-6' y='12' width='12' height='7' rx='2' fill='#F2A99A' strokeWidth='2.5' className='stroke-tree-outline' />
                        </g>
                    </svg>

                    <span className='inline-flex h-6 items-center gap-1.5 rounded-full bg-block-list-soft px-2.5 text-xs font-semibold text-toast-success'>
                        <svg
                            width='13'
                            height='13'
                            viewBox='0 0 24 24'
                            fill='none'
                            stroke='currentColor'
                            strokeWidth='2'
                            strokeLinecap='round'
                            strokeLinejoin='round'
                            aria-hidden='true'
                        >
                            <circle cx='12' cy='12' r='9' />
                            <path d='M12 7v5l3 2' />
                        </svg>
                        {t('mobilePlaceholder.comingSoon')}
                    </span>

                    <h1 className='font-heading text-[32px] leading-[1.15] font-medium tracking-[-0.015em]'>{t('mobilePlaceholder.title')}</h1>
                    <p className='text-[17px] leading-[1.6] text-muted-foreground'>{t('mobilePlaceholder.description')}</p>

                    <div className='flex w-full items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 text-left'>
                        <span className='inline-flex size-9 shrink-0 items-center justify-center rounded-[8px] bg-block-link-soft text-block-link'>
                            <svg
                                width='17'
                                height='17'
                                viewBox='0 0 24 24'
                                fill='none'
                                stroke='currentColor'
                                strokeWidth='2'
                                strokeLinecap='round'
                                strokeLinejoin='round'
                                aria-hidden='true'
                            >
                                <rect x='4' y='4' width='16' height='11' rx='1.5' />
                                <path d='M2 19h20' />
                            </svg>
                        </span>
                        <div className='flex flex-col gap-0.5'>
                            <span className='text-[15px] font-semibold'>{t('mobilePlaceholder.screenWidthTitle')}</span>
                            <span className='text-[13px] leading-[1.45] text-muted-foreground'>{t('mobilePlaceholder.screenWidthDescription')}</span>
                        </div>
                    </div>

                    <span className='text-[13px] leading-[1.45] text-muted-foreground'>{t('mobilePlaceholder.saved')}</span>
                </main>
            </div>
        </div>
    );
};
