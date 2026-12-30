import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { AppHeader } from '@/components/layout/AppHeader';
import { PageContainer } from '@/components/layout/PageContainer';
import { EntityConstructorForm } from '@/features/entities/components/EntityConstructorForm';
import { useCreateEntity } from '@/features/entities/queries/use-create-entity';
import { useEntity } from '@/features/entities/queries/use-entity';
import { useSetEntityMarker } from '@/features/entities/queries/use-set-entity-marker';
import { useSetEntityVisibility } from '@/features/entities/queries/use-set-entity-visibility';
import { useUpdateEntity } from '@/features/entities/queries/use-update-entity';
import type { EntityMarker, EntityVisibility, SaveEntityPayload } from '@/features/entities/types';
import { useCategory } from '@/features/categories/queries/use-category';
import { useOnboarding } from '@/features/onboarding/hooks/use-onboarding';
import { useTopic } from '@/features/topics/queries/use-topic';
import { useDeleteEntity } from '#/features/entities/queries/use-delete-entity.ts';

type EntityConstructorPageProps = {
    categoryId: string;
    topicId: string;
    entityId?: string;
};

export function EntityConstructorPage({ categoryId, topicId, entityId }: EntityConstructorPageProps) {
    const navigate = useNavigate();
    const { t } = useTranslation();

    const { data: category, isLoading: isCategoryLoading } = useCategory(categoryId);
    const { data: topic, isLoading: isTopicLoading } = useTopic(categoryId, topicId);
    const { mutate: createEntity, isPending: isCreating } = useCreateEntity(categoryId, topicId);
    const { data: entity, isLoading: isEntityLoading } = useEntity({ categoryId, topicId, entityId });
    const { mutate: updateEntity, isPending: isUpdating } = useUpdateEntity(categoryId, topicId, entityId ?? '');
    const { mutate: deleteEntity, isPending: isDeleting } = useDeleteEntity(categoryId, topicId);
    const { mutateAsync: setEntityMarker } = useSetEntityMarker();
    const { mutateAsync: setEntityVisibility } = useSetEntityVisibility();
    // Starts the library stats request with the page's own requests. The form calls this too, but it mounts after the data,
    // so without this call the Tip panel would arrive late and push the form down.
    useOnboarding();

    const isEditMode = Boolean(entityId);
    const isLoading = isCategoryLoading || isTopicLoading || (isEditMode && isEntityLoading);
    const isSaving = isCreating || isUpdating;

    function handleMarkerChange(marker: EntityMarker | null) {
        if (!entityId) return Promise.resolve();
        return setEntityMarker({ categoryId, topicId, entityId, marker });
    }

    function handleVisibilityChange(visibility: EntityVisibility) {
        if (!entityId) return Promise.resolve();
        return setEntityVisibility({ categoryId, topicId, entityId, visibility });
    }

    if (isLoading) {
        return (
            <div className='flex-1'>
                <AppHeader />
                <PageContainer className='flex flex-col gap-4 py-8'>
                    <p className='text-muted-foreground'>{t('entities.constructor.loading')}</p>
                </PageContainer>
            </div>
        );
    }

    // Only missing data shows this screen. isError is not checked: a failed background refetch keeps the data, and unmounting the form would lose unsaved text.
    if (!category || !topic || (isEditMode && !entity)) {
        return (
            <div className='flex-1'>
                <AppHeader />
                <PageContainer className='flex flex-col gap-4 py-8'>
                    <h1 className='font-heading text-2xl font-semibold tracking-tight'>{t('entities.cards.notFound')}</h1>
                    <p className='text-muted-foreground'>{t('entities.constructor.unableToLoad')}</p>
                </PageContainer>
            </div>
        );
    }

    function navigateToTopic() {
        navigate({
            to: '/categories/$categoryId/topics/$topicId',
            params: { categoryId, topicId },
        });
    }

    const handleSave = (payload: SaveEntityPayload) => {
        if (isEditMode && entityId) {
            updateEntity(payload);
            return;
        }

        createEntity(payload);
    };

    const handleDelete = (onDeleted: () => void) => {
        if (!entityId) return;

        deleteEntity(
            { entityId },
            {
                onSuccess: () => {
                    onDeleted();
                    navigateToTopic();
                },
            },
        );
    };

    return (
        <div className='flex-1'>
            <AppHeader />
            <EntityConstructorForm
                entity={entity}
                categoryId={categoryId}
                topicId={topicId}
                entityId={entityId}
                breadcrumbs={{
                    category: { id: categoryId, name: category.name },
                    topic: { id: topicId, name: topic.name },
                }}
                isSaving={isSaving}
                isDeleting={isDeleting}
                onSave={handleSave}
                onLeave={navigateToTopic}
                onMarkerChange={handleMarkerChange}
                onVisibilityChange={handleVisibilityChange}
                onDelete={isEditMode ? handleDelete : undefined}
            />
        </div>
    );
}
