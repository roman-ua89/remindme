import { PlayIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/** The ▶ inside a sentence: a small filled Play icon, with the word "Revise" for screen readers. The locale texts hold it as `<play/>`. */
export const PlayGlyph = () => {
    const { t } = useTranslation();

    return (
        <span className='inline-flex align-[-2px]'>
            <PlayIcon aria-hidden='true' fill='currentColor' className='size-3' />
            <span className='sr-only'>{t('howItWorks.play')}</span>
        </span>
    );
};
