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
import { Button } from '@/components/ui/button';
import { ListRow, listRowActionClassName } from '@/components/shared/ListRow';
import { EditCategoryPopover } from '@/features/categories/components/EditCategoryPopover';
import { EntityMarkerDots } from '@/features/entities/components/EntityMarkerDots';
import { PlayButton } from '@/features/player/components/PlayButton';
import type { Category } from '@/features/categories/types';
import { Tooltip, TooltipContent, TooltipTrigger } from '#/components/ui/tooltip.tsx';

type CategoryCardProps = {
    category: Category;
    onDelete: (id: string) => void;
    isHighlighted?: boolean;
};

export const CategoryCard = ({ category, onDelete, isHighlighted = false }: CategoryCardProps) => {
    const { t } = useTranslation();
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const canDelete = category.topicCount === 0;
    const canPlay = category.entityCount > 0;

    function handleRemove() {
        onDelete(category.id);
        setDeleteDialogOpen(false);
    }

    return (
        <ListRow
            title={
                <Link to='/categories/$categoryId' params={{ categoryId: category.id }}>
                    {category.name}
                </Link>
            }
            meta={`${t('categories.topicCount', { count: category.topicCount })} · ${t('categories.cardCount', { count: category.entityCount })}`}
            details={
                <>
                    <EntityMarkerDots
                        hidden={category.hasExcludedEntities}
                        hiddenLabel={t('categories.someCardsHidden')}
                        markers={category.markers}
                    />
                    {canPlay ? <span className='text-sm tabular-nums text-muted-foreground'>{category.completion}%</span> : null}
                </>
            }
            actions={
                <>
                    <PlayButton
                        scope={{ type: 'category', categoryId: category.id }}
                        disabled={!canPlay}
                        ariaLabel={t('categories.playLabel')}
                        className={listRowActionClassName.play}
                        isHighlighted={isHighlighted}
                    />
                    <EditCategoryPopover category={category} triggerClassName={listRowActionClassName.edit} />
                    <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                        {!canDelete ? (
                            <Tooltip>
                                <TooltipTrigger render={<span className='inline-flex' />}>
                                    <Button
                                        variant='destructive'
                                        size='icon'
                                        className={listRowActionClassName.remove}
                                        aria-label={t('categories.deleteLabel')}
                                        disabled
                                    >
                                        <Trash2Icon />
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>{t('categories.onlyEmptyRemovable')}</p>
                                </TooltipContent>
                            </Tooltip>
                        ) : (
                            <AlertDialogTrigger
                                render={
                                    <Button
                                        variant='destructive'
                                        size='icon'
                                        className={listRowActionClassName.remove}
                                        aria-label={t('categories.deleteLabel')}
                                    >
                                        <Trash2Icon />
                                    </Button>
                                }
                            />
                        )}
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>{t('categories.deleteTitle')}</AlertDialogTitle>
                                <AlertDialogDescription>{t('categories.deleteDescription', { name: category.name })}</AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel variant='default'>{t('common.cancel')}</AlertDialogCancel>
                                <AlertDialogAction variant='destructive' onClick={handleRemove}>
                                    {t('categories.remove')}
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </>
            }
        />
    );
};
