import { Link } from '@tanstack/react-router';
import { Trash2Icon } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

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
import { ListRow, listRowActionClassName } from '@/components/shared/ListRow';
import { MemoryMeter } from '@/components/shared/MemoryMeter';
import { VisibilitySwitch } from '@/components/shared/VisibilitySwitch';
import { Button } from '@/components/ui/button';
import { EntityMarkerDots } from '@/features/entities/components/EntityMarkerDots';
import { EditTopicPopover } from '@/features/topics/components/EditTopicPopover';
import { useSetTopicVisibility } from '@/features/topics/queries/use-set-topic-visibility';
import { PlayButton } from '@/features/player/components/PlayButton';
import type { Topic } from '@/features/topics/types';
import { Tooltip, TooltipContent, TooltipTrigger } from '#/components/ui/tooltip.tsx';

type TopicCardProps = {
    topic: Topic;
    onDelete: (id: string) => void;
    isHighlighted?: boolean;
};

export const TopicCard = ({ topic, onDelete, isHighlighted = false }: TopicCardProps) => {
    const { t } = useTranslation();
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const { mutateAsync: setTopicVisibility } = useSetTopicVisibility();
    const canDelete = topic.entityCount === 0;
    const canPlay = topic.entityCount > 0;

    function handleRemove() {
        onDelete(topic.id);
        setDeleteDialogOpen(false);
    }

    return (
        <ListRow
            title={
                <Link to='/categories/$categoryId/topics/$topicId' params={{ categoryId: topic.categoryId, topicId: topic.id }}>
                    {topic.name}
                </Link>
            }
            meta={t('topics.cardCount', { count: topic.entityCount })}
            hidden={topic.visibility === 'excluded'}
            details={
                <>
                    <EntityMarkerDots hidden={topic.hasExcludedEntities} hiddenLabel={t('topics.someCardsHidden')} markers={topic.markers} />
                    <MemoryMeter counts={topic.memory} />
                    <VisibilitySwitch
                        included={topic.visibility === 'included'}
                        disabled={topic.entityCount === 0}
                        onChange={(included) =>
                            setTopicVisibility({
                                categoryId: topic.categoryId,
                                topicId: topic.id,
                                visibility: included ? 'included' : 'excluded',
                            })
                        }
                        ariaLabel={t('topics.visibilityLabel')}
                        onTooltip={t('topics.excludeTooltip')}
                        offTooltip={t('topics.includeTooltip')}
                    />
                </>
            }
            actions={
                <>
                    <PlayButton
                        scope={{ type: 'topic', topicId: topic.id }}
                        disabled={!canPlay}
                        ariaLabel={t('topics.playLabel')}
                        className={listRowActionClassName.play}
                        isHighlighted={isHighlighted}
                    />
                    <EditTopicPopover topic={topic} triggerClassName={listRowActionClassName.edit} />
                    <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                        {!canDelete ? (
                            <Tooltip>
                                <TooltipTrigger render={<span className='inline-flex' />}>
                                    <Button
                                        variant='destructive'
                                        size='icon'
                                        className={listRowActionClassName.remove}
                                        aria-label={t('topics.deleteLabel')}
                                        disabled
                                    >
                                        <Trash2Icon />
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>{t('topics.onlyEmptyRemovable')}</p>
                                </TooltipContent>
                            </Tooltip>
                        ) : (
                            <AlertDialogTrigger
                                render={
                                    <Button
                                        variant='destructive'
                                        size='icon'
                                        className={listRowActionClassName.remove}
                                        aria-label={t('topics.deleteLabel')}
                                    >
                                        <Trash2Icon />
                                    </Button>
                                }
                            />
                        )}
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>{t('topics.deleteTitle')}</AlertDialogTitle>
                                <AlertDialogDescription>{t('topics.deleteDescription', { name: topic.name })}</AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel variant='default'>{t('common.cancel')}</AlertDialogCancel>
                                <AlertDialogAction variant='destructive' onClick={handleRemove}>
                                    {t('topics.remove')}
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </>
            }
        />
    );
};
