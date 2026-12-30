import type { EntityBlockForm } from '@/features/entities/types';

/**
 * Copies of the blocks with their own blur opened: a code block shows its code, a list shows its right side.
 * Used when "Show answer" is pressed on a card in recall mode. The input blocks are not changed.
 */
export function openBlurredBlocks(blocks: EntityBlockForm[]): EntityBlockForm[] {
    return blocks.map((block) => {
        switch (block.blockType) {
            case 'code':
                return { ...block, contentJson: { ...block.contentJson, blurredByDefault: false } };
            case 'list':
                return { ...block, contentJson: { ...block.contentJson, blurRightSideByDefault: false } };
            default:
                return { ...block };
        }
    });
}
