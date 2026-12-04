import { useMutation } from '@tanstack/react-query';

import { uploadMedia } from '@/features/media/api';
import { toastApiError } from '@/lib/auth';

export function useUploadMedia() {
    return useMutation({
        mutationFn: uploadMedia,
        onError: (error) => {
            toastApiError(error, 'Failed to upload image');
        },
    });
}
