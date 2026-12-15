import { useMutation } from '@tanstack/react-query';

import { markPlayerOpened } from '@/features/player/api';

/**
 * Records that the Player was opened (`POST /player/opened`, idempotent on the server).
 * No error toast: a failed request is ignored, so the next Player visit shows Tip 3 again.
 */
export function useMarkPlayerOpened() {
    return useMutation({
        mutationFn: () => markPlayerOpened(),
    });
}
