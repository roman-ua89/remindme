import { SearchIcon, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Spinner } from '@/components/ui/spinner';

type ListSearchInputProps = {
    value: string;
    onChange: (value: string) => void;
    isPending?: boolean;
    showClean?: boolean;
    onClean?: () => void;
    placeholder?: string;
};

export const ListSearchInput = ({ value, onChange, isPending = false, showClean = false, onClean, placeholder }: ListSearchInputProps) => {
    const { t } = useTranslation();

    return (
        <InputGroup className='w-60'>
            <InputGroupInput placeholder={placeholder ?? t('shared.search.placeholder')} value={value} onChange={(e) => onChange(e.target.value)} />
            {isPending ? (
                <InputGroupAddon align='inline-start'>
                    <Spinner aria-label={t('common.loading')} />
                </InputGroupAddon>
            ) : (
                <InputGroupAddon align='inline-start'>
                    <SearchIcon />
                </InputGroupAddon>
            )}
            {showClean && (
                <Button type='button' variant='ghost' size='icon' aria-label={t('shared.search.clear')} onClick={onClean}>
                    <X />
                </Button>
            )}
        </InputGroup>
    );
};
