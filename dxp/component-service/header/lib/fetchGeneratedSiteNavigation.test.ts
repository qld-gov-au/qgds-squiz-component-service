import {describe, expect, it, vi} from 'vitest';
import {
    buildGeneratedNavigationEndpoint,
    fetchGeneratedSiteNavigation,
    parseGeneratedNavigationTree,
    resolveSiteRootAssetUrl,
} from './fetchGeneratedSiteNavigation';

const sampleTree = [
    {
        id: '45447',
        url: 'https://example.com/hubs',
        title: 'Hub',
        children: [
            {id: '1', url: 'https://example.com/hubs/child', title: 'Child', children: []},
            {
                id: '2',
                url: 'https://google.com',
                title: 'External',
                children: [],
            },
        ],
    },
];

describe('buildGeneratedNavigationEndpoint', () => {
    it('appends SQ_DESIGN_NAME with ? when no query', () => {
        expect(buildGeneratedNavigationEndpoint('https://example.com/site')).toBe(
            'https://example.com/site?SQ_DESIGN_NAME=generate-site-navigation',
        );
    });

    it('appends SQ_DESIGN_NAME with & when query exists', () => {
        expect(buildGeneratedNavigationEndpoint('https://example.com/site?foo=bar')).toBe(
            'https://example.com/site?foo=bar&SQ_DESIGN_NAME=generate-site-navigation',
        );
    });
});

describe('parseGeneratedNavigationTree', () => {
    it('maps hubs and children to depth 2', () => {
        const items = parseGeneratedNavigationTree(sampleTree, 2);
        expect(items).toHaveLength(1);
        expect(items[0]?.title).toBe('Hub');
        expect(items[0]?.children).toHaveLength(2);
        expect(items[0]?.children?.[1]?.url).toBe('https://google.com');
    });

    it('trims grandchildren at depth 2', () => {
        const deep = [
            {
                id: 'a',
                url: '/a',
                title: 'A',
                children: [
                    {
                        id: 'b',
                        url: '/a/b',
                        title: 'B',
                        children: [{id: 'c', url: '/a/b/c', title: 'C', children: []}],
                    },
                ],
            },
        ];
        const items = parseGeneratedNavigationTree(deep, 2);
        expect(items[0]?.children?.[0]?.children).toBeUndefined();
    });

    it('returns empty for non-array input', () => {
        expect(parseGeneratedNavigationTree({})).toEqual([]);
    });
});

describe('resolveSiteRootAssetUrl', () => {
    it('returns url from resolveUri', async () => {
        const url = await resolveSiteRootAssetUrl('matrix-asset://api/1', {
            fns: {
                resolveUri: vi.fn().mockResolvedValue({url: 'https://example.com/root'}),
            },
        });
        expect(url).toBe('https://example.com/root');
    });

    it('returns url from resolveMatrixAssetById for numeric id', async () => {
        const url = await resolveSiteRootAssetUrl('45049', {
            fns: {
                resolveMatrixAssetById: vi.fn().mockResolvedValue({id: '45049', url: 'https://example.com/site'}),
            },
        });
        expect(url).toBe('https://example.com/site');
    });

    it('returns empty when resolveUri throws', async () => {
        const url = await resolveSiteRootAssetUrl('matrix-asset://api/1', {
            fns: {
                resolveUri: vi.fn().mockRejectedValue(new Error('fail')),
            },
        });
        expect(url).toBe('');
    });
});

describe('fetchGeneratedSiteNavigation', () => {
    const navUri = 'matrix-asset://api/45049';

    it('fails when navigation asset is missing', async () => {
        const result = await fetchGeneratedSiteNavigation(undefined);
        expect(result.ok).toBe(false);
        if (!result.ok) {
            expect(result.errorMessage).toContain('site root asset');
        }
    });

    it('fails when resolveUri returns no url', async () => {
        const result = await fetchGeneratedSiteNavigation(navUri, {
            fns: {resolveUri: vi.fn().mockResolvedValue({})},
        });
        expect(result.ok).toBe(false);
    });

    it('parses JSON from text/plain body', async () => {
        const fetchImpl = vi.fn().mockResolvedValue({
            ok: true,
            text: async () => JSON.stringify(sampleTree),
        });

        const result = await fetchGeneratedSiteNavigation(
            navUri,
            {
                fns: {
                    resolveUri: vi.fn().mockResolvedValue({url: 'https://example.com/site'}),
                },
            },
            {fetchImpl},
        );

        expect(result.ok).toBe(true);
        if (result.ok) {
            expect(result.items[0]?.children).toHaveLength(2);
            expect(fetchImpl).toHaveBeenCalledWith(
                'https://example.com/site?SQ_DESIGN_NAME=generate-site-navigation',
                expect.objectContaining({headers: {Accept: 'application/json'}}),
            );
        }
    });

    it('reports HTTP errors', async () => {
        const fetchImpl = vi.fn().mockResolvedValue({ok: false, status: 500, text: async () => ''});

        const result = await fetchGeneratedSiteNavigation(
            navUri,
            {
                fns: {
                    resolveUri: vi.fn().mockResolvedValue({url: 'https://example.com/site'}),
                },
            },
            {fetchImpl},
        );

        expect(result.ok).toBe(false);
        if (!result.ok) {
            expect(result.errorMessage).toContain('HTTP 500');
        }
    });

    it('reports invalid JSON', async () => {
        const fetchImpl = vi.fn().mockResolvedValue({
            ok: true,
            text: async () => 'not json',
        });

        const result = await fetchGeneratedSiteNavigation(
            navUri,
            {
                fns: {
                    resolveUri: vi.fn().mockResolvedValue({url: 'https://example.com/site'}),
                },
            },
            {fetchImpl},
        );

        expect(result.ok).toBe(false);
        if (!result.ok) {
            expect(result.errorMessage).toContain('invalid JSON');
        }
    });

    it('reports empty items', async () => {
        const fetchImpl = vi.fn().mockResolvedValue({
            ok: true,
            text: async () => '[]',
        });

        const result = await fetchGeneratedSiteNavigation(
            navUri,
            {
                fns: {
                    resolveUri: vi.fn().mockResolvedValue({url: 'https://example.com/site'}),
                },
            },
            {fetchImpl},
        );

        expect(result.ok).toBe(false);
    });
});