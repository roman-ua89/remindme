import { Folder } from 'lucide-react';
import { useTranslation } from 'react-i18next';

type FirstCardSaveNoteProps = {
    categoryName: string;
    topicName: string;
};

/** Says where the first card is saved. The names are typed by users, so they are rendered as text children, never as HTML. */
export const FirstCardSaveNote = ({ categoryName, topicName }: FirstCardSaveNoteProps) => {
    const { t } = useTranslation();

    return (
        <div className='flex items-center gap-2.5 rounded-[14px] border bg-card px-4 py-3 text-sm text-tip-foreground'>
            <span className='flex size-7 shrink-0 items-center justify-center rounded-lg bg-muted'>
                <Folder aria-hidden className='size-[15px]' />
            </span>
            <p>
                {t('entities.firstCard.saveBefore')}
                <strong className='font-semibold'>
                    {categoryName}
                    {t('entities.firstCard.pathSeparator')}
                    {topicName}
                </strong>
                {t('entities.firstCard.saveAfter')}
            </p>
        </div>
    );
};
