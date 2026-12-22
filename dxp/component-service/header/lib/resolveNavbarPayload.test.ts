import {beforeEach, describe, expect, it, vi} from 'vitest';
import masterBrandData from '../example.data.json';
import {fetchGeneratedSiteNavigation} from './fetchGeneratedSiteNavigation';
import {resolveNavbarPayload} from './resolveNavbarPayload';

const {generatedHub} = vi.hoisted(() => ({
    generatedHub: {
        id: 'live-hub',
        title: 'Live hub',
        url: '/live',
        children: [
            {
                id: 'child-1',
                title: 'Child page',
                url: '/live/child',
            },
        ],
    },
}));

vi.mock('./fetchGeneratedSiteNavigation', () => ({
    hasSiteRootAssetId: (value: unknown) => typeof value === 'string' && value.trim() !== '',
    fetchGeneratedSiteNavigation: vi.fn(),
}));

vi.mock('../../../utils/matrix/siteLineage/index', () => ({
    resolveHeaderHomeUrl: vi.fn(() => '/'),
}));

const navUri = 'matrix-asset://apiIdentifier/45049';

describe('resolveNavbarPayload', () => {
    beforeEach(() => {
        vi.mocked(fetchGeneratedSiteNavigation).mockReset();
        vi.mocked(fetchGeneratedSiteNavigation).mockResolvedValue({
            ok: true,
            items: [generatedHub],
            assetUrl: 'https://example.com/site',
        });
    });

    it('uses preview navigation when navigation asset is not configured', async () => {
        const payload = await resolveNavbarPayload(undefined, masterBrandData);
        expect(payload.navigation.some((item) => item.text === 'Simple list')).toBe(true);
        expect(fetchGeneratedSiteNavigation).not.toHaveBeenCalled();
    });

    it('returns empty nav with error when no asset and no preview navigation', async () => {
        const payload = await resolveNavbarPayload(undefined, {
            brandLayout: 'masterBrand',
        });
        expect(payload.navigation).toHaveLength(0);
        expect(payload.navError).toContain('site root asset');
    });

    it('prefers generated nav over preview when navigation asset is set', async () => {
        const payload = await resolveNavbarPayload({env: {}}, {
            ...masterBrandData,
            siteRootAssetId: navUri,
        });
        expect(payload.navigation.some((item) => item.text === 'Live hub')).toBe(true);
        expect(payload.navigation.some((item) => item.text === 'Simple list')).toBe(false);
        expect(fetchGeneratedSiteNavigation).toHaveBeenCalledWith(navUri, expect.anything());
    });

    it('uses manifest preview navigation on local dev even when navigation asset is set', async () => {
        const payload = await resolveNavbarPayload(
            {
                env: {IS_LOCAL: 'true'},
            },
            {
                ...masterBrandData,
                siteRootAssetId: navUri,
            },
        );

        expect(payload.navigation.some((item) => item.text === 'Simple list')).toBe(true);
        expect(payload.navigation.some((item) => item.text === 'Live hub')).toBe(false);
        expect(fetchGeneratedSiteNavigation).not.toHaveBeenCalled();
    });

    it('returns navError when generated fetch fails', async () => {
        vi.mocked(fetchGeneratedSiteNavigation).mockResolvedValueOnce({
            ok: false,
            errorMessage: 'Main navigation: HTTP 404 from https://example.com',
        });

        const payload = await resolveNavbarPayload({env: {}}, {
            brandLayout: 'masterBrand',
            siteRootAssetId: navUri,
        });

        expect(payload.navigation).toHaveLength(0);
        expect(payload.navError).toContain('HTTP 404');
    });
});