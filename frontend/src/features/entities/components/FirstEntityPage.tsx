import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { AppHeader } from '@/components/layout/AppHeader';
import { PageContainer } from '@/components/layout/PageContainer';
import { EntityConstructorForm } from '@/features/entities/components/EntityConstructorForm';
import { FirstCardSaveNote } from '@/features/entities/components/FirstCardSaveNote';
import { useCreateFirstEntity } from '@/features/entities/queries/use-create-first-entity';
import { useFirstEntityTarget } from '@/features/entities/queries/use-first-entity-target';
import type { SaveEntityPayload } from '@/features/entities/types';
import { useOnboarding } from '@/features/onboarding/hooks/use-onboarding';

/** The first card: no category or topic is needed up front. The server creates "My category › My topic" when the user has no topic yet. */
export const FirstEntityPage = () => {
    const navigate = useNavigate();
    const { t } = useTranslation();
    const { data, isError } = useFirstEntityTarget();
    const { mutate: createFirstEntity, isPending: isSaving } = useCreateFirstEntity();
    // Starts the library stats request with the page's own requests. The form calls this too, but it mounts after the data,
    // so without this call the Tip panel would arrive late and push the form down.
    useOnboarding();

    // Only missing data shows the error: isError alone would unmount the form on a failed background refetch and lose unsaved text.
    if (isError && !data) {
        return (
            <div className='flex-1'>
                <AppHeader />
                <PageContainer className='flex flex-col gap-4 py-8'>
                    <p className='text-muted-foreground'>{t('entities.constructor.unableToLoad')}</p>
                </PageContainer>
            </div>
        );
    }

    if (!data) {
        return (
            <div className='flex-1'>
                <AppHeader />
                <PageContainer className='flex flex-col gap-4 py-8'>
                    <p className='text-muted-foreground'>{t('entities.constructor.loading')}</p>
                </PageContainer>
            </div>
        );
    }

    const target = data.target;
    const defaultCategoryName = t('entities.firstCard.categoryName');
    const defaultTopicName = t('entities.firstCard.topicName');
    const categoryName = target?.categoryName ?? defaultCategoryName;
    const topicName = target?.topicName ?? defaultTopicName;

    const goHome = () => {
        navigate({ to: '/' });
    };

    const handleSave = (payload: SaveEntityPayload) => {
        createFirstEntity({ ...payload, categoryName: defaultCategoryName, topicName: defaultTopicName });
    };

    return (
        <div className='flex-1'>
            <AppHeader />
            <EntityConstructorForm
                breadcrumbs={{
                    category: target ? { id: target.categoryId, name: target.categoryName } : { name: defaultCategoryName },
                    topic: target ? { id: target.topicId, name: target.topicName } : { name: defaultTopicName },
                }}
                saveNote={<FirstCardSaveNote categoryName={categoryName} topicName={topicName} />}
                isSaving={isSaving}
                onSave={handleSave}
                onLeave={goHome}
            />
        </div>
    );
};
