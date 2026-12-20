import { useTranslation } from 'react-i18next';

import { translateMessage } from '@/i18n/translate';

type FieldErrorProps = {
    message?: string;
};

export function FieldError({ message }: FieldErrorProps) {
    // Subscribes to the language, so a shown message re-translates when the language changes.
    useTranslation();
    if (!message) return null;
    return <p className='text-sm text-destructive'>{translateMessage(message)}</p>;
}
