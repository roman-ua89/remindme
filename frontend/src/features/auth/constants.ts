/** Small accent text links on the auth screens (sign-in dialog and the /auth pages). */
export const AUTH_LINK_CLASS_NAME =
    'rounded-sm text-sm font-medium text-primary-hover underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50';

/** Views of the auth dialog on the home page, chosen by the `auth` search param (`/?auth=register`). */
export const AUTH_VIEWS = ['login', 'register', 'forgot', 'check-email'] as const;

export type AuthView = (typeof AUTH_VIEWS)[number];

declare module '@tanstack/react-router' {
    interface HistoryState {
        /** Set by registration for the check-email view, so the address stays out of the URL. It survives a reload of the tab. */
        registeredEmail?: string;
    }
}
