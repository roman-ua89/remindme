import type { ComponentProps } from 'react';

const KBD_CLASS =
    'mx-0.5 inline-block min-w-6 rounded-md border border-input bg-card px-1.5 py-px text-center font-sans text-xs font-semibold text-foreground';

/** Keyboard key chip for Player hints; the children are the key name, e.g. `1` or `Space`. */
export const Kbd = (props: ComponentProps<'kbd'>) => <kbd className={KBD_CLASS} {...props} />;
