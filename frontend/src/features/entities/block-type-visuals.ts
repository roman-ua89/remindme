import type { ParseKeys } from 'i18next';
import { Code2, FileText, Image, Link2, List } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import type { BlockType } from '@/features/entities/types';

export type BlockTypeVisual = {
    /** Translation key of the block type's name. */
    label: ParseKeys;
    /** Translation key of the one-line hint shown under the label in the Constructor template list. */
    description: ParseKeys;
    icon: LucideIcon;
    /** Icon tile: soft background plus strong foreground (block-type tokens in index.css). */
    tileClassName: string;
};

export const BLOCK_TYPE_VISUALS: Record<BlockType, BlockTypeVisual> = {
    text: {
        label: 'entities.blockTypes.text.label',
        description: 'entities.blockTypes.text.description',
        icon: FileText,
        tileClassName: 'bg-block-text-soft text-block-text',
    },
    code: {
        label: 'entities.blockTypes.code.label',
        description: 'entities.blockTypes.code.description',
        icon: Code2,
        tileClassName: 'bg-block-code-soft text-block-code',
    },
    image: {
        label: 'entities.blockTypes.image.label',
        description: 'entities.blockTypes.image.description',
        icon: Image,
        tileClassName: 'bg-block-image-soft text-block-image',
    },
    list: {
        label: 'entities.blockTypes.list.label',
        description: 'entities.blockTypes.list.description',
        icon: List,
        tileClassName: 'bg-block-list-soft text-block-list',
    },
    link: {
        label: 'entities.blockTypes.link.label',
        description: 'entities.blockTypes.link.description',
        icon: Link2,
        tileClassName: 'bg-block-link-soft text-block-link',
    },
};
