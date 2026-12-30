import { describe, expect, it } from 'vitest';

import type { EntityBlockForm } from '@/features/entities/types';
import { openBlurredBlocks } from '@/features/player/utils/open-blurred-blocks';

const blocks: EntityBlockForm[] = [
    { clientId: 'text', blockType: 'text', contentJson: { type: 'doc' } },
    { clientId: 'code', blockType: 'code', contentJson: { language: 'javascript', value: 'console.log(1);', blurredByDefault: true } },
    { clientId: 'list', blockType: 'list', contentJson: { blurRightSideByDefault: true }, rows: [{ leftValue: 'Cat', rightValue: 'Kot' }] },
    { clientId: 'link', blockType: 'link', contentJson: { title: 'Docs', url: 'https://example.com/docs' } },
];

describe('openBlurredBlocks', () => {
    it('opens the blur of code and list blocks', () => {
        const result = openBlurredBlocks(blocks);

        expect(result[1]).toStrictEqual({ ...blocks[1], contentJson: { language: 'javascript', value: 'console.log(1);', blurredByDefault: false } });
        expect(result[2]).toStrictEqual({ ...blocks[2], contentJson: { blurRightSideByDefault: false } });
    });

    it('keeps the other blocks as they are', () => {
        const result = openBlurredBlocks(blocks);

        expect(result[0]).toStrictEqual(blocks[0]);
        expect(result[3]).toStrictEqual(blocks[3]);
    });

    it('returns new objects', () => {
        const result = openBlurredBlocks(blocks);

        expect(result).toHaveLength(blocks.length);
        result.forEach((block, index) => expect(block).not.toBe(blocks[index]));
    });

    it('does not change the input blocks', () => {
        const before = structuredClone(blocks);

        openBlurredBlocks(blocks);

        expect(blocks).toStrictEqual(before);
    });

    it('returns an empty list for a card without blocks', () => {
        expect(openBlurredBlocks([])).toStrictEqual([]);
    });
});
