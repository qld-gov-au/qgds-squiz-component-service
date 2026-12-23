import {resolveLineageContentApiFetchImpl} from '../../../utils/matrix/contentApiLocalProxy/resolveLineageContentApiFetchImpl.js';
import {assertContentApiFetchUrl, resolveCtxPageUrl} from '../../../utils/matrix/pageUrl/index.js';
import {
    buildLineageLinkLookup,
    buildLineageMaps,
    extractMetadataStringByFieldKey,
    isMenuLinkedChild,
    isNavigableAsset,
    resolveAssetName,
    resolveAssetNavigationUrl,
} from '../../../utils/matrix/siteLineage/index.js';
import {buildSectionChildrenContentApiUrl, buildSiteLineageFetchHeaders} from '../../../utils/matrix/siteLineage/fetchSiteLineage.js';
import {resolveLineageMetadataBag} from '../../../utils/matrix/siteLineage/lineageMetadataBag.js';
import type {DxpComponentInfo, NavigationCardItem, SiteLineagePayload} from '../../../utils/matrix/siteLineage/types.js';
import type {CardListingDisplay} from '../types.js';

export interface ResolveChildCardsOptions {
    display?: CardListingDisplay;
    /** Metadata key holding the description (`name-and-description` only). */
    descriptionMetadataFieldKey?: string;
    /** Overrides the Matrix fetch, for tests. */
    fetchImpl?: typeof fetch;
}

/** Use the AMAPI proxy when configured, otherwise a wrapped global fetch. */
function resolveFetch(info: DxpComponentInfo | undefined): typeof fetch {
    const proxy = resolveLineageContentApiFetchImpl(info);
    if (proxy) {
        return proxy;
    }
    // Never pass bare globalThis.fetch: Miniflare throws "Illegal invocation".
    return ((input: RequestInfo | URL, init?: RequestInit) => globalThis.fetch(input, init)) as typeof fetch;
}

/** Content API `base_url` from the page the component is on (`info.ctx.url` origin). */
export function resolveListingChildrenBaseUrl(info: DxpComponentInfo | undefined): string {
    const pageUrl = resolveCtxPageUrl(info);
    if (!pageUrl) {
        return '';
    }

    try {
        const absolute = pageUrl.includes('://') ? pageUrl : `https://placeholder.local${pageUrl.startsWith('/') ? pageUrl : `/${pageUrl}`}`;
        return new URL(absolute).origin;
    } catch {
        return '';
    }
}

export function resolveChildCardsFromLineage(rootId: string, lineage: SiteLineagePayload): NavigationCardItem[] {
    const {childrenMap} = buildLineageMaps(lineage);
    const assetById = new Map((lineage.assets ?? []).map((asset) => [String(asset.id), asset]));
    const childIds = childrenMap.get(rootId) ?? [];
    const linkLookup = buildLineageLinkLookup(lineage.links);

    const items: NavigationCardItem[] = [];
    for (const childId of childIds) {
        if (!isMenuLinkedChild(childId, linkLookup, rootId)) continue;

        const asset = assetById.get(childId);
        if (!isNavigableAsset(asset)) continue;

        items.push({
            id: childId,
            title: resolveAssetName(asset),
            url: resolveAssetNavigationUrl(asset),
        });
    }

    return items;
}

function attachDescriptionsFromLineage(
    items: NavigationCardItem[],
    lineage: SiteLineagePayload,
    fieldKey: string,
): NavigationCardItem[] {
    const assetById = new Map((lineage.assets ?? []).map((asset) => [String(asset.id), asset]));

    return items.map((item) => {
        const asset = assetById.get(item.id);
        const metadata = resolveLineageMetadataBag(null, asset);
        const description = extractMetadataStringByFieldKey(metadata, fieldKey);
        return description ? {...item, description} : item;
    });
}

/**
 * Direct, menu-visible, navigable child pages of `rootId`, in API order.
 * Returns [] when the lookup fails.
 */
export async function resolveChildCards(rootId: string, info: DxpComponentInfo | undefined, options: ResolveChildCardsOptions = {}): Promise<NavigationCardItem[]> {
    if (!rootId) {
        return [];
    }

    try {
        const fetchImpl = options.fetchImpl ?? resolveFetch(info);
        const urlResolutionBase = resolveListingChildrenBaseUrl(info);
        const wantsDescription = options.display === 'name-and-description' && Boolean(options.descriptionMetadataFieldKey?.trim());
        const data = wantsDescription ? 'urls,metadata' : 'urls';

        const endpoint = buildSectionChildrenContentApiUrl(info, rootId, {
            urlResolutionBase: urlResolutionBase || undefined,
            depth: 1,
            includeAssetTypes: true,
            data,
        });
        const headers = buildSiteLineageFetchHeaders(info, {contentApi: true});

        assertContentApiFetchUrl(endpoint, 'cards-listing children');
        const response = await fetchImpl(endpoint, {headers});

        if (!response.ok) {
            return [];
        }

        const lineage = (await response.json()) as SiteLineagePayload;
        const items = resolveChildCardsFromLineage(rootId, lineage);

        if (!wantsDescription || items.length === 0) {
            return items;
        }

        return attachDescriptionsFromLineage(items, lineage, options.descriptionMetadataFieldKey!.trim());
    } catch {
        return [];
    }
}