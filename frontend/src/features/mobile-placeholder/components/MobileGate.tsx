import type { ReactNode } from 'react';

import { MobilePlaceholder } from './MobilePlaceholder';

type MobileGateProps = {
    children: ReactNode;
};

/**
 * Shows the mobile placeholder below 768px and the app from 768px up.
 * Remove this folder and unwrap MobileGate in routes/__root.tsx once the mobile layout is ready.
 */
export const MobileGate = ({ children }: MobileGateProps) => (
    <>
        <MobilePlaceholder />
        <div className='hidden md:contents'>{children}</div>
    </>
);
