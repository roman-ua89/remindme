import { PencilIcon, Trash2Icon } from 'lucide-react';
import { useState } from 'react';

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { ListRow, listRowActionClassName } from '@/components/shared/ListRow';
import { VisibilitySwitch } from '@/components/shared/VisibilitySwitch';
import { EntityMarkerDots } from '@/features/entities/components/EntityMarkerDots';
import { MemoryChip } from '@/features/entities/components/MemoryChip';
import { useSetEntityVisibility } from '@/features/entities/queries/use-set-entity-visibility';
import { PlayButton } from '@/features/player/components/PlayButton';
import type { EntityListItem } from '@/features/entities/types';
import { when } from '@/features/entities/utils/when';
import { getCurrentLanguage } from '@/i18n';
import { getDateLocale } from '@/i18n/date-locale';
import { Link, useParams } from '@tanstack/react-router';
import { format, parseISO } from 'date-fns';
import { useTranslation } from 'react-i18next';

type EntityCardProps = {
    entity: EntityListItem;
    onEdit: (id: string) => void;
    onRemove: (id: string) => void;
    isHighlighted?: boolean;
};

export const EntityCard = ({ entity, onEdit, onRemove, isHighlighted = false }: EntityCardProps) => {
    const { categoryId, topicId } = useParams({
        from: '/_app/categories/$categoryId/topics/$topicId/',
    });
    const [removeDialogOpen, setRemoveDialogOpen] = useState(false);
    const { mutateAsync: setEntityVisibility } = useSetEntityVisibility();
    const { t } = useTranslation();

    function handleRemove() {
        onRemove(entity.id);
        setRemoveDialogOpen(false);
    }

    const dateFormat = 'd-MM-yyyy';
    const dateOptions = { locale: getDateLocale() };
    const createdLabel = t('entities.cardRow.created', { date: format(parseISO(entity.createdAt), dateFormat, dateOptions) });
    const meta = entity.lastRevisedOn
        ? `${createdLabel} · ${t('memory.revised', { when: when(entity.lastRevisedOn, new Date(), getCurrentLanguage()) })}`
        : createdLabel;
    const isExcluded = entity.visibility === 'excluded';

    return (
        <ListRow
            title={
                <Link to='/categories/$categoryId/topics/$topicId/entities/$entityId' params={{ categoryId, topicId, entityId: entity.id }}>
                    {entity.title}
                </Link>
            }
            meta={meta}
            hidden={isExcluded}
            details={
                <>
                    <EntityMarkerDots hidden={isExcluded} markers={entity.marker ? [entity.marker] : []} />
                    <MemoryChip state={entity.memoryState} step={entity.memoryStep} />
                    <VisibilitySwitch
                        included={entity.visibility === 'included'}
                        onChange={(included) =>
                            setEntityVisibility({
                                categoryId,
                                topicId,
                                entityId: entity.id,
                                visibility: included ? 'included' : 'excluded',
                            })
                        }
                        ariaLabel={t('entities.visibility.label')}
                        onTooltip={t('entities.visibility.shown')}
                        offTooltip={t('entities.visibility.hidden')}
                    />
                </>
            }
            actions={
                <>
                    <PlayButton
                        scope={{ type: 'entity', entityId: entity.id }}
                        ariaLabel={t('entities.cardRow.play')}
                        className={listRowActionClassName.play}
                        isHighlighted={isHighlighted}
                    />
                    <Button
                        variant='ghost'
                        size='icon'
                        aria-label={t('entities.cardRow.edit')}
                        className={listRowActionClassName.edit}
                        onClick={() => onEdit(entity.id)}
                    >
                        <PencilIcon />
                    </Button>
                    <AlertDialog open={removeDialogOpen} onOpenChange={setRemoveDialogOpen}>
                        <AlertDialogTrigger
                            render={
                                <Button
                                    variant='destructive'
                                    size='icon'
                                    className={listRowActionClassName.remove}
                                    aria-label={t('entities.cardRow.remove')}
                                >
                                    <Trash2Icon />
                                </Button>
                            }
                        />
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>{t('entities.cardRow.removeTitle')}</AlertDialogTitle>
                                <AlertDialogDescription>{t('entities.cardRow.removeDescription', { title: entity.title })}</AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel variant='secondary'>{t('common.cancel')}</AlertDialogCancel>
                                <AlertDialogAction variant='destructive' onClick={handleRemove}>
                                    {t('entities.cardRow.removeConfirm')}
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </>
            }
        />
    );
};
