import type { Category } from '@/features/categories/types';
import { CategoryCard } from '@/features/categories/components/CategoryCard';

type CategoryListProps = {
    categories: Category[];
    onDelete: (id: string) => void;
    /** Rings the first category whose Play button is enabled. */
    highlightFirstPlayable?: boolean;
};

export function CategoryList({ categories, onDelete, highlightFirstPlayable = false }: CategoryListProps) {
    const firstPlayableIndex = highlightFirstPlayable ? categories.findIndex((category) => category.entityCount > 0) : -1;

    return (
        <div className='flex flex-col gap-3'>
            {categories.map((category, index) => (
                <CategoryCard key={category.id} category={category} onDelete={onDelete} isHighlighted={index === firstPlayableIndex} />
            ))}
        </div>
    );
}
