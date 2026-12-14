import { EntityCard } from '@/features/entities/components/EntityCard';
import type { EntityListItem } from '@/features/entities/types';

type EntityListProps = {
    entities: EntityListItem[];
    onEdit: (id: string) => void;
    onRemove: (id: string) => void;
    /** Rings the first entity that is included in the Player. */
    highlightFirstPlayable?: boolean;
};

export function EntityList({ entities, onEdit, onRemove, highlightFirstPlayable = false }: EntityListProps) {
    const firstPlayableIndex = highlightFirstPlayable ? entities.findIndex((entity) => entity.visibility === 'included') : -1;

    return (
        <div className='flex flex-col gap-3'>
            {entities.map((entity, index) => (
                <EntityCard key={entity.id} entity={entity} onEdit={onEdit} onRemove={onRemove} isHighlighted={index === firstPlayableIndex} />
            ))}
        </div>
    );
}
