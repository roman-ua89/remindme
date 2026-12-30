import { useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useFieldArray } from 'react-hook-form';
import { Trans, useTranslation } from 'react-i18next';
import { ChevronLeft, Save, Trash2 } from 'lucide-react';

import { PageContainer } from '@/components/layout/PageContainer';
import { AppBreadcrumbs } from '@/components/shared/AppBreadcrumbs';
import { AlertDialog } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import { EntityContentPanel } from '@/features/entities/components/EntityContentPanel';
import { EntityPreview } from '@/features/entities/components/EntityPreview';
import { EntityTemplatesPanel } from '@/features/entities/components/EntityTemplatesPanel';
import { entityConstructorFormSchema } from '@/features/entities/schemas';
import type { BlockType, Entity, EntityConstructorFormValues, EntityMarker, EntityVisibility, SaveEntityPayload } from '@/features/entities/types';
import { createBlock } from '@/features/entities/utils/block-factory';
import { toEntityFormValues } from '@/features/entities/utils/to-form-values';
import { toSaveEntityPayload } from '@/features/entities/utils/to-save-payload';
import { GettingStarted } from '@/features/onboarding/components/GettingStarted';
import { useOnboarding } from '@/features/onboarding/hooks/use-onboarding';

export type EntityConstructorFormProps = {
    /** The saved card in edit mode; undefined while creating */
    entity?: Entity;
    /** Edit mode only: the preview reads the card by these ids */
    categoryId?: string;
    topicId?: string;
    entityId?: string;
    /** Breadcrumb names; an item without an id shows as plain text */
    breadcrumbs: {
        category: { id?: string; name: string };
        topic: { id?: string; name: string };
    };
    /** Shown under the stepper, above the panels */
    saveNote?: ReactNode;
    isSaving: boolean;
    isDeleting?: boolean;
    onSave: (payload: SaveEntityPayload) => void;
    /** Back, and Discard in the unsaved-changes dialog */
    onLeave: () => void;
    onMarkerChange?: (marker: EntityMarker | null) => Promise<unknown>;
    onVisibilityChange?: (visibility: EntityVisibility) => Promise<unknown>;
    /** Shows "Delete this card" when given. Call `onDeleted` once the card is gone, before leaving the page. */
    onDelete?: (onDeleted: () => void) => void;
};

const resolveNothing = () => Promise.resolve();

export const EntityConstructorForm = ({
    entity,
    categoryId,
    topicId,
    entityId,
    breadcrumbs,
    saveNote,
    isSaving,
    isDeleting = false,
    onSave,
    onLeave,
    onMarkerChange = resolveNothing,
    onVisibilityChange = resolveNothing,
    onDelete,
}: EntityConstructorFormProps) => {
    const { t } = useTranslation();
    const [hoveredTemplate, setHoveredTemplate] = useState<BlockType | null>(null);
    const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [isPreviewMode, setIsPreviewMode] = useState(false);
    const { tip } = useOnboarding();

    const isEditMode = Boolean(entityId);

    const form = useForm<EntityConstructorFormValues>({
        resolver: zodResolver(entityConstructorFormSchema),
        defaultValues: {
            title: '',
            recallMode: true,
            blocks: [],
        },
    });

    const {
        control,
        handleSubmit,
        reset,
        watch,
        formState: { isDirty: isFormDirty },
    } = form;
    const { fields, append, remove, move } = useFieldArray({
        control,
        name: 'blocks',
    });

    const watchTitle = watch('title');
    const watchRecallMode = watch('recallMode');

    const lastResetKeyRef = useRef<string | null>(null);

    useLayoutEffect(() => {
        if (!entity) return;

        // Only Constructor saves change editedAt; visibility/marker refetches keep the same key and must not wipe unsaved edits.
        const resetKey = `${entity.id}:${entity.editedAt ?? entity.createdAt}`;
        if (lastResetKeyRef.current === resetKey) return;

        lastResetKeyRef.current = resetKey;
        reset(toEntityFormValues(entity));
    }, [entity, reset]);

    function handleInsertTemplate(type: BlockType) {
        if (fields.length >= 20) return;
        append(createBlock(type));
        setHoveredTemplate(null);
    }

    function handleReorderBlocks(from: number, to: number) {
        move(from, to);
    }

    const onSubmit = (values: EntityConstructorFormValues) => {
        onSave(toSaveEntityPayload(values));
    };

    const showDeleteConfirmation = () => {
        setDeleteDialogOpen(true);
    };

    const handleDelete = () => {
        onDelete?.(() => setDeleteDialogOpen(false));
    };

    const returnBack = () => {
        if (!isFormDirty) {
            onLeave();
        } else {
            setCancelDialogOpen(true);
        }
    };

    const togglePreviewMode = () => {
        setIsPreviewMode(!isPreviewMode);
    };

    return (
        <>
            {isPreviewMode && categoryId && topicId && entityId ? (
                <EntityPreview categoryId={categoryId} topicId={topicId} entityId={entityId} togglePreviewMode={togglePreviewMode} />
            ) : null}

            <PageContainer className={`py-8 ${isPreviewMode ? 'hidden' : ''}`}>
                <form className='flex flex-col gap-6 mb-6' onSubmit={handleSubmit(onSubmit)}>
                    <div className='flex items-start justify-between gap-4'>
                        <div className='flex min-w-0 flex-col gap-1 mb-2'>
                            <AppBreadcrumbs
                                category={breadcrumbs.category}
                                topic={breadcrumbs.topic}
                                entity={{ id: entityId ?? '', name: watchTitle || entity?.title || '' }}
                            />
                        </div>

                        <div className='flex shrink-0 items-center gap-2'>
                            <Button onClick={returnBack} variant={'outline'}>
                                <ChevronLeft /> {t('common.back')}
                            </Button>
                            <Button type='submit' variant='positive' disabled={isSaving || !isFormDirty || !fields.length}>
                                <Save /> {isSaving ? t('entities.constructor.saving') : t('common.save')}
                            </Button>
                        </div>
                    </div>

                    <GettingStarted page='constructor' />

                    {saveNote}

                    <div className='flex gap-6'>
                        <EntityContentPanel
                            control={control}
                            blocks={fields}
                            hoveredTemplate={hoveredTemplate}
                            onRemoveBlock={remove}
                            onReorderBlocks={handleReorderBlocks}
                            marker={entity?.marker ?? null}
                            onMarkerChange={onMarkerChange}
                            markerDisabled={!isEditMode}
                            recallMode={watchRecallMode}
                        />

                        <EntityTemplatesPanel
                            control={control}
                            blocks={fields}
                            entityId={entityId}
                            blockCount={fields.length}
                            onHoverTemplate={setHoveredTemplate}
                            onInsertTemplate={handleInsertTemplate}
                            togglePreviewMode={togglePreviewMode}
                            visibility={entity?.visibility}
                            onVisibilityChange={onVisibilityChange}
                            isHighlighted={tip === 1}
                        />
                    </div>
                </form>
                {onDelete && (
                    <Button variant='destructive' onClick={showDeleteConfirmation}>
                        <Trash2 /> {t('entities.constructor.deleteCard')}
                    </Button>
                )}
            </PageContainer>

            <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
                <DialogContent showCloseButton={false}>
                    <DialogHeader>
                        <DialogTitle>{t('entities.constructor.discardTitle')}</DialogTitle>
                        <DialogDescription>{t('entities.constructor.discardDescription')}</DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button type='button' variant='outline' onClick={() => setCancelDialogOpen(false)}>
                            {t('entities.constructor.keepEditing')}
                        </Button>
                        <Button
                            type='button'
                            variant='destructive'
                            onClick={() => {
                                setCancelDialogOpen(false);
                                onLeave();
                            }}
                        >
                            {t('entities.constructor.discard')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <DialogContent showCloseButton={false}>
                    <DialogHeader>
                        <DialogTitle>{t('entities.constructor.deleteTitle')}</DialogTitle>
                        <DialogDescription>
                            <Trans i18nKey='entities.constructor.deleteDescription' values={{ title: watchTitle }} components={{ bold: <b /> }} />
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button type='button' variant='secondary' onClick={() => setDeleteDialogOpen(false)} disabled={isDeleting}>
                            {t('common.cancel')}
                        </Button>
                        <Button
                            disabled={isDeleting}
                            type='button'
                            variant='destructive'
                            onClick={() => {
                                handleDelete();
                            }}
                        >
                            {isDeleting && <Spinner />}
                            {t('common.delete')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </AlertDialog>
        </>
    );
};
