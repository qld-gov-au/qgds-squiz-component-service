import {describe, expect, it, vi} from 'vitest';
import {resolveChildCards} from './resolveChildCards';
import type {DxpComponentInfo} from '../../../utils/matrix/siteLineage/types';

/**
 * Child lookup tests. Every request is answered by a stubbed fetch with
 * inline fixtures. Nothing reaches a real Matrix origin.
 */

const info: DxpComponentInfo = {
    env: {
        MX_API: 'https://fixture.test/__api',
        BEARER_AUTH: 'token',
    },
    ctx: {
        url: 'https://fixture.test/qgds-cs/some-page',
    },
};

const ROOT = '100';

interface Route {
    status?: number;
    body: unknown;
}

/** Route stubbed responses by a substring of the request URL. */
function stubFetch(routes: Record<string, Route>) {
    return vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        const key = Object.keys(routes).find((path) => url.includes(path));
        if (!key) {
            return {ok: false, status: 404, json: async () => ({})} as Response;
        }
        const route = routes[key];
        const status = route.status ?? 200;
        return {
            ok: status >= 200 && status < 300,
            status,
            json: async () => route.body,
        } as Response;
    }) as unknown as typeof fetch & ReturnType<typeof vi.fn>;
}

const childrenPayload = {
    links: [
        {parent_asset_id: ROOT, child_asset_id: '201', link_type: 1},
        {parent_asset_id: ROOT, child_asset_id: '202', link_type: 1},
        {parent_asset_id: ROOT, child_asset_id: '203', link_type: 2},
        {parent_asset_id: ROOT, child_asset_id: '204', link_type: 1},
        {parent_asset_id: ROOT, child_asset_id: '205', link_type: 1},
        {parent_asset_id: ROOT, child_asset_id: '206', link_type: 1},
    ],
    assets: [
        {
            id: '201',
            type: 'page_content',
            name: 'First page',
            url: '/first',
            status: {code: 'live'},
        },
        {
            id: '202',
            type: 'page_content',
            name: 'Second page',
            url: '/second',
            status: {code: 'live'},
        },
        {
            id: '203',
            type: 'page_content',
            name: 'Hidden page',
            url: '/hidden',
            status: {code: 'live'},
        },
        {
            id: '204',
            type: 'image',
            name: 'A picture',
            url: '/picture.png',
            status: {code: 'live'},
        },
        {
            id: '205',
            type: 'page_content',
            name: 'Archived page',
            url: '/archived',
            status: {code: 'archived'},
        },
        {
            id: '206',
            type: 'page_content',
            name: 'No URL page',
            status: {code: 'live'},
        },
    ],
};

const routesFor = (extra: Record<string, Route> = {}) => ({
    [`/assets/${ROOT}/children`]: {body: childrenPayload},
    ...extra,
});

describe('resolveChildCards', () => {
    it('includes page_redirect children with a menu link, name and url', async () => {
        const fetchImpl = stubFetch({
            [`/assets/${ROOT}/children`]: {
                body: {
                    links: [
                        {parent_asset_id: ROOT, child_asset_id: '301', type: 1},
                        {parent_asset_id: ROOT, child_asset_id: '201', link_type: 1},
                    ],
                    assets: [
                        {
                            id: '301',
                            type: 'page_redirect',
                            name: 'Moved page',
                            url: '/moved',
                            status: {code: 'live'},
                        },
                        {
                            id: '201',
                            type: 'page_content',
                            name: 'First page',
                            url: '/first',
                            status: {code: 'live'},
                        },
                    ],
                },
            },
        });

        const items = await resolveChildCards(ROOT, info, {fetchImpl});

        expect(items.map((item) => item.id)).toEqual(['301', '201']);
        expect(items[0]).toEqual({
            id: '301',
            title: 'Moved page',
            url: '/moved',
        });
    });

    it('returns direct menu-visible navigable children in API order', async () => {
        const fetchImpl = stubFetch(routesFor());

        const items = await resolveChildCards(ROOT, info, {fetchImpl});

        expect(items.map((item) => item.id)).toEqual(['201', '202']);
        expect(items[0]).toEqual({
            id: '201',
            title: 'First page',
            url: '/first',
        });
    });

    it('excludes hidden links, non-navigable types, archived pages and children without a URL', async () => {
        const fetchImpl = stubFetch(routesFor());

        const items = await resolveChildCards(ROOT, info, {fetchImpl});
        const ids = items.map((item) => item.id);

        expect(ids).not.toContain('203'); // hidden link
        expect(ids).not.toContain('204'); // image, not a navigable type
        expect(ids).not.toContain('205'); // archived
        expect(ids).not.toContain('206'); // no url from API
    });

    it('makes one children request with data=urls and base_url from ctx.url origin', async () => {
        const fetchImpl = stubFetch(routesFor());

        await resolveChildCards(ROOT, info, {fetchImpl});

        expect(fetchImpl).toHaveBeenCalledTimes(1);
        const childUrl = String(fetchImpl.mock.calls[0][0]);
        expect(childUrl).toContain('depth=1');
        expect(childUrl).toContain(`/assets/${ROOT}/children`);
        expect(childUrl).toContain('data=urls');
        expect(childUrl).not.toContain('metadata');
        expect(childUrl).toContain('base_url=https%3A%2F%2Ffixture.test');
        expect(childUrl.startsWith('https://fixture.test/__api')).toBe(true);
    });

    it('returns empty when the root has no child pages', async () => {
        const fetchImpl = stubFetch({
            [`/assets/${ROOT}/children`]: {
                body: {links: [], assets: []},
            },
        });

        const items = await resolveChildCards(ROOT, info, {fetchImpl});

        expect(items).toEqual([]);
    });

    it('returns empty when the children request fails', async () => {
        const fetchImpl = stubFetch({
            [`/assets/${ROOT}/children`]: {status: 500, body: {}},
        });

        const items = await resolveChildCards(ROOT, info, {fetchImpl});

        expect(items).toEqual([]);
    });

    it('returns empty without a root id and makes no request', async () => {
        const fetchImpl = stubFetch(routesFor());

        const items = await resolveChildCards('', info, {fetchImpl});

        expect(items).toEqual([]);
        expect(fetchImpl).not.toHaveBeenCalled();
    });

    it('does not fetch metadata in name mode', async () => {
        const fetchImpl = stubFetch(routesFor());

        const items = await resolveChildCards(ROOT, info, {
            fetchImpl,
            display: 'name',
            descriptionMetadataFieldKey: 'page-lead',
        });

        const childUrl = String(fetchImpl.mock.calls[0][0]);
        expect(childUrl).not.toContain('metadata');
        expect(items.every((item) => item.description === undefined)).toBe(true);
    });

    it('requests urls and metadata in one call for name-and-description', async () => {
        const fetchImpl = stubFetch({
            [`/assets/${ROOT}/children`]: {
                body: {
                    ...childrenPayload,
                    assets: [
                        {
                            id: '201',
                            type: 'page_content',
                            name: 'First page',
                            url: '/first',
                            status: {code: 'live'},
                            metadata: {
                                'page-lead': {value: 'Lead text for first'},
                            },
                        },
                        {
                            id: '202',
                            type: 'page_content',
                            name: 'Second page',
                            url: '/second',
                            status: {code: 'live'},
                            metadata: {
                                other: 'not the lead',
                            },
                        },
                    ],
                },
            },
        });

        const items = await resolveChildCards(ROOT, info, {
            fetchImpl,
            display: 'name-and-description',
            descriptionMetadataFieldKey: 'page-lead',
        });

        expect(fetchImpl).toHaveBeenCalledTimes(1);
        const childUrl = String(fetchImpl.mock.calls[0][0]);
        expect(childUrl).toContain('data=urls%2Cmetadata');

        expect(items.find((item) => item.id === '201')?.description).toBe('Lead text for first');
        expect(items.find((item) => item.id === '202')?.description).toBeUndefined();
    });

    it('keeps the card without a description when metadata is missing on the child', async () => {
        const fetchImpl = stubFetch({
            [`/assets/${ROOT}/children`]: {
                body: {
                    links: childrenPayload.links.filter((link) => ['201', '202'].includes(String(link.child_asset_id))),
                    assets: [
                        {
                            id: '201',
                            type: 'page_content',
                            name: 'First page',
                            url: '/first',
                            status: {code: 'live'},
                        },
                        {
                            id: '202',
                            type: 'page_content',
                            name: 'Second page',
                            url: '/second',
                            status: {code: 'live'},
                            metadata: {'page-lead': 'Second lead'},
                        },
                    ],
                },
            },
        });

        const items = await resolveChildCards(ROOT, info, {
            fetchImpl,
            display: 'name-and-description',
            descriptionMetadataFieldKey: 'page-lead',
        });

        expect(items.map((item) => item.id)).toEqual(['201', '202']);
        expect(items[0].description).toBeUndefined();
        expect(items[1].description).toBe('Second lead');
    });

    it('does not request metadata when no key is set', async () => {
        const fetchImpl = stubFetch(routesFor());

        await resolveChildCards(ROOT, info, {
            fetchImpl,
            display: 'name-and-description',
            descriptionMetadataFieldKey: '  ',
        });

        const childUrl = String(fetchImpl.mock.calls[0][0]);
        expect(childUrl).not.toContain('metadata');
    });
});