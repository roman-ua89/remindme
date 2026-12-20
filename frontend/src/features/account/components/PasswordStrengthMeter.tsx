import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@remindme/contracts/auth';
import type { ParseKeys } from 'i18next';
import { useTranslation } from 'react-i18next';

import { FieldError } from '@/components/shared/FieldError';
import { getPasswordStrength } from '@/features/account/utils/password-strength';
import type { PasswordStrength } from '@/features/account/utils/password-strength';
import { cn } from '@/lib/utils';

type PasswordStrengthMeterProps = {
    password: string;
    /** Replaces the hint while the field has an error. */
    error?: string;
};

const BARS = [1, 2, 3, 4] as const;

const LABEL_KEYS: Record<PasswordStrength['label'], ParseKeys> = {
    'Too short': 'account.passwordStrength.tooShort',
    Weak: 'account.passwordStrength.weak',
    Fair: 'account.passwordStrength.fair',
    Good: 'account.passwordStrength.good',
    Strong: 'account.passwordStrength.strong',
};

/** Bar colour for each score. Bars above the score stay muted. */
const FILL_BY_SCORE = {
    1: 'bg-destructive',
    2: 'bg-block-image',
    3: 'bg-positive-checked',
    4: 'bg-positive-checked',
} as const;

/** Advisory only: it shows how strong the new password is and never blocks the submit. */
export const PasswordStrengthMeter = ({ password, error }: PasswordStrengthMeterProps) => {
    const { t } = useTranslation();
    // Nothing to measure yet, but a field error still has to show (for example "Password must be at least 6 characters" after the field is cleared).
    if (!password) return <FieldError message={error} />;

    const { score, label } = getPasswordStrength(password);

    return (
        <div className='grid gap-2'>
            <div aria-hidden='true' className='grid grid-cols-4 gap-1.5'>
                {BARS.map((bar) => (
                    <span key={bar} className={cn('h-1.5 rounded-full', bar <= score ? FILL_BY_SCORE[score] : 'bg-muted')} />
                ))}
            </div>
            {error ? (
                <FieldError message={error} />
            ) : (
                <p className='text-[13px] text-muted-foreground'>
                    {t('account.passwordStrength.hint', { label: t(LABEL_KEYS[label]), min: PASSWORD_MIN_LENGTH, max: PASSWORD_MAX_LENGTH })}
                </p>
            )}
        </div>
    );
};
