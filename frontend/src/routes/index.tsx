import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { AUTH_VIEWS } from '@/features/auth/constants';
import { HomePage } from '@/features/home/components/HomePage';
import { getSafeRedirect } from '@/lib/auth';

const homeSearchSchema = z
    .object({
        /** Open view of the auth dialog (set by the auth guards, the header's Log in button and the dialog links); absent means closed. */
        auth: z.enum(AUTH_VIEWS).optional().catch(undefined),
        /** Legacy `{ login: true }` links (old bookmarks) mean `auth: 'login'`. */
        login: z.boolean().optional().catch(undefined),
        /** The page a guard turned the guest away from; sign-in opens it. Dropped unless it is a path on this site. */
        redirect: z.string().optional().catch(undefined),
    })
    .transform(({ auth, login, redirect }) => ({
        auth: auth ?? (login ? 'login' : undefined),
        redirect: getSafeRedirect(redirect),
    }));

export const Route = createFileRoute('/')({
    validateSearch: homeSearchSchema,
    component: HomePage,
});
