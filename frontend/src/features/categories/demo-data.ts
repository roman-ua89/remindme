import type { Category } from '@/features/categories/types';

export const DEMO_CATEGORIES: Category[] = [
    {
        id: '1',
        name: 'English',
        topicCount: 3,
        entityCount: 10,
        memory: { new: 6, learning: 2, memorized: 2 },
        markers: [],
        hasExcludedEntities: false,
    },
    {
        id: '2',
        name: 'TypeScript',
        topicCount: 2,
        entityCount: 6,
        memory: { new: 6, learning: 0, memorized: 0 },
        markers: [],
        hasExcludedEntities: false,
    },
    {
        id: '3',
        name: 'React',
        topicCount: 1,
        entityCount: 6,
        memory: { new: 6, learning: 0, memorized: 0 },
        markers: [],
        hasExcludedEntities: false,
    },
    {
        id: '4',
        name: 'NodeJS',
        topicCount: 0,
        entityCount: 0,
        memory: { new: 0, learning: 0, memorized: 0 },
        markers: [],
        hasExcludedEntities: false,
    },
];
