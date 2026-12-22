import {describe, expect, it} from 'vitest';
import {resolveNavigationLayout} from './resolveHeaderNavigationConfig';

describe('resolveHeaderNavigationConfig', () => {
    it('defaults navigation layout to simpleList', () => {
        expect(resolveNavigationLayout(undefined)).toBe('simpleList');
        expect(resolveNavigationLayout({brandLayout: 'masterBrand'})).toBe('simpleList');
        expect(resolveNavigationLayout({navigation: {layout: 'simpleList'}})).toBe('simpleList');
    });

    it('resolves megaMenu when configured', () => {
        expect(resolveNavigationLayout({navigation: {layout: 'megaMenu'}})).toBe('megaMenu');
    });
});