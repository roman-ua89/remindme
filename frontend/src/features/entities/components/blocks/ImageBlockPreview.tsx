import { useTranslation } from 'react-i18next';

type ImageBlockPreviewProps = {
    previewUrl?: string;
};

export function ImageBlockPreview({ previewUrl }: ImageBlockPreviewProps) {
    const { t } = useTranslation();

    if (!previewUrl) {
        return <p className='text-sm text-muted-foreground'>{t('entities.imageBlock.unavailable')}</p>;
    }

    return (
        <div className='overflow-hidden rounded-md border border-input bg-muted/30'>
            <img src={previewUrl} alt={t('entities.imageBlock.cardAlt')} className='max-h-64 w-full object-contain' />
        </div>
    );
}
