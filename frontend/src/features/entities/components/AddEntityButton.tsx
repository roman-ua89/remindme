import { useNavigate } from '@tanstack/react-router';
import { PlusIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';

type AddEntityButtonProps = {
    categoryId: string;
    topicId: string;
};

export function AddEntityButton({ categoryId, topicId }: AddEntityButtonProps) {
    const navigate = useNavigate();
    const { t } = useTranslation();

    return (
        <Button
            onClick={() => {
                navigate({
                    to: '/categories/$categoryId/topics/$topicId/entities/new',
                    params: { categoryId, topicId },
                });
            }}
        >
            <PlusIcon />
            {t('entities.cards.addCard')}
        </Button>
    );
}
