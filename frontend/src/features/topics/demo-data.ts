import { DEMO_CATEGORIES } from '@/features/categories/demo-data';
import type { Category } from '@/features/categories/types';
import type { Topic } from '@/features/topics/types';

export const DEMO_TOPICS: Topic[] = [
    {
        id: 't1',
        name: 'Verbs',
        categoryId: '1',
        entityCount: 5,
        memory: { new: 5, learning: 0, memorized: 0 },
        markers: [],
        visibility: 'included',
        hasExcludedEntities: false,
    },
    {
        id: 't2',
        name: 'Idioms',
        categoryId: '1',
        entityCount: 3,
        memory: { new: 3, learning: 0, memorized: 0 },
        markers: [],
        visibility: 'included',
        hasExcludedEntities: false,
    },
    {
        id: 't3',
        name: 'Grammar',
        categoryId: '1',
        entityCount: 2,
        memory: { new: 2, learning: 0, memorized: 0 },
        markers: [],
        visibility: 'included',
        hasExcludedEntities: false,
    },
    {
        id: 't4',
        name: 'Generics',
        categoryId: '2',
        entityCount: 4,
        memory: { new: 4, learning: 0, memorized: 0 },
        markers: [],
        visibility: 'included',
        hasExcludedEntities: false,
    },
    {
        id: 't5',
        name: 'Utility Types',
        categoryId: '2',
        entityCount: 2,
        memory: { new: 2, learning: 0, memorized: 0 },
        markers: [],
        visibility: 'included',
        hasExcludedEntities: false,
    },
    {
        id: 't6',
        name: 'Hooks',
        categoryId: '3',
        entityCount: 6,
        memory: { new: 6, learning: 0, memorized: 0 },
        markers: [],
        visibility: 'included',
        hasExcludedEntities: false,
    },
];

export function getCategoryById(categoryId: string): Category | undefined {
    return DEMO_CATEGORIES.find((category) => category.id === categoryId);
}

export function getTopicsByCategoryId(categoryId: string): Topic[] {
    return DEMO_TOPICS.filter((topic) => topic.categoryId === categoryId);
}
