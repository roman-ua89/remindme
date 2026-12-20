import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { uploadMedia } from '@/features/media/api';
import { toastApiError } from '@/lib/auth';

export function useUploadMedia() {
    const { t } = useTranslation();

    return useMutation({
        mutationFn: uploadMedia,
        onError: (error) => {
            toastApiError(error, t('entities.imageBlock.uploadFailed'));
        },
    });
}
