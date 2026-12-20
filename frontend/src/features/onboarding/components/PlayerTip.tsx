import type { ReactNode } from 'react';
import { Trans, useTranslation } from 'react-i18next';

interface PlayerTipProps {
    onDismiss: () => void;
}

const Bold = ({ children }: { children?: ReactNode }) => <b className='font-semibold text-foreground'>{children}</b>;

/** The tags used in the tip text: `<bold>` is emphasis. */
const TIP_COMPONENTS = { bold: <Bold /> };

/** Tip 3: explains Done / Skip / Stop on the user's first Player visit. Same green card as Tip 2. */
export const PlayerTip = ({ onDismiss }: PlayerTipProps) => {
    const { t } = useTranslation();

    return (
        <section
            aria-label={t('onboarding.playerTip.title')}
            className='flex flex-col gap-3.5 rounded-[18px] border border-positive-soft-border bg-card px-5 py-4 shadow-[0_6px_18px_rgba(46,38,32,0.05)]'
        >
            <div className='flex items-center justify-between gap-4'>
                <span className='text-xs font-semibold uppercase tracking-[0.1em] text-positive-hover'>{t('onboarding.playerTip.title')}</span>
                <button type='button' onClick={onDismiss} className='text-[13px] text-muted-foreground hover:text-foreground'>
                    {t('onboarding.gotIt')}
                </button>
            </div>

            <div className='flex items-center gap-3.5 rounded-xl bg-positive-soft px-3.5 py-3 text-[15px] leading-normal text-tip-foreground'>
                <p className='flex-1'>
                    <Trans i18nKey='onboarding.playerTip.body' components={TIP_COMPONENTS} />
                </p>
            </div>
        </section>
    );
};
