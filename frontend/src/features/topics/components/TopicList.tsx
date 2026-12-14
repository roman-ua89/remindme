import { TopicCard } from '@/features/topics/components/TopicCard';
import type { Topic } from '@/features/topics/types';

type TopicListProps = {
    topics: Topic[];
    onDelete: (id: string) => void;
    /** Rings the first topic whose Play button is enabled. */
    highlightFirstPlayable?: boolean;
};

export function TopicList({ topics, onDelete, highlightFirstPlayable = false }: TopicListProps) {
    const firstPlayableIndex = highlightFirstPlayable ? topics.findIndex((topic) => topic.entityCount > 0) : -1;

    return (
        <div className='flex flex-col gap-3'>
            {topics.map((topic, index) => (
                <TopicCard key={topic.id} topic={topic} onDelete={onDelete} isHighlighted={index === firstPlayableIndex} />
            ))}
        </div>
    );
}
