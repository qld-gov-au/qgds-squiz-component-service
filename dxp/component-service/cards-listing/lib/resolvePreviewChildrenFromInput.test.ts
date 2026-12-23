import {describe, expect, it} from 'vitest';
import {resolvePreviewChildrenFromInput} from './resolvePreviewChildrenFromInput.js';

describe('resolvePreviewChildrenFromInput', () => {
    it('returns null when previewChildren is missing or empty', () => {
        expect(resolvePreviewChildrenFromInput(undefined)).toBeNull();
        expect(resolvePreviewChildrenFromInput({previewChildren: []})).toBeNull();
    });

    it('normalizes valid preview children', () => {
        const items = resolvePreviewChildrenFromInput({
            previewChildren: [
                {title: 'Get started', url: '/get-started'},
                {id: '2', title: 'Components', url: '/components', description: 'Blurb'},
            ],
        });

        expect(items).toEqual([
            {id: 'preview-1', title: 'Get started', url: '/get-started'},
            {id: '2', title: 'Components', url: '/components', description: 'Blurb'},
        ]);
    });
});