import {squizLinkFieldsFromContentApiAsset} from '../../../utils/squizLink';
import type {DxpComponentInfo} from '../../../utils/matrix/siteLineage/types';
import type {SectionNavigationItem} from '../../../utils/matrix/siteLineage/types';

export const GENERATE_SITE_NAVIGATION_DESIGN = 'generate-site-navigation';

interface RawGeneratedNavNode {
    id?: unknown;
    url?: unknown;
    title?: unknown;
    children?: unknown;
}

function normalizeItemUrl(value: unknown): string {
    if (typeof value !== 'string') {
        return '';
    }
    const trimmed = value.trim();
    if (!trimmed) {
        return '';
    }
    return trimmed.replace(/\/_nocache$/i, '') || trimmed;
}

function toSectionItem(node: unknown, levels: number): SectionNavigationItem | null {
    if (!node || typeof node !== 'object') {
        return null;
    }
    const raw = node as RawGeneratedNavNode;
    const id = String(raw.id ?? '').trim();
    const title = typeof raw.title === 'string' ? raw.title.trim() : '';
    const url = normalizeItemUrl(raw.url);
    if (!id || !title || !url) {
        return null;
    }

    const children =
        levels > 1 && Array.isArray(raw.children)
            ? raw.children
                  .map((child) => toSectionItem(child, levels - 1))
                  .filter((child): child is SectionNavigationItem => child !== null)
            : [];

    return {id, title, url, ...(children.length > 0 ? {children} : {})};
}

/** Map generate-site-navigation JSON array to header section nav items (hub + one child level by default). */
export function parseGeneratedNavigationTree(tree: unknown, maxDepth = 2): SectionNavigationItem[] {
    if (!Array.isArray(tree)) {
        return [];
    }
    return tree
        .map((node) => toSectionItem(node, maxDepth))
        .filter((item): item is SectionNavigationItem => item !== null);
}

export function buildGeneratedNavigationEndpoint(assetUrl: string): string {
    const trimmed = assetUrl.trim();
    const separator = trimmed.includes('?') ? '&' : '?';
    return `${trimmed}${separator}SQ_DESIGN_NAME=${GENERATE_SITE_NAVIGATION_DESIGN}`;
}

export function hasSiteRootAssetId(siteRootAssetId: unknown): siteRootAssetId is string {
    return typeof siteRootAssetId === 'string' && siteRootAssetId.trim() !== '';
}

function isMatrixAssetUri(value: string): boolean {
    return value.startsWith('matrix-asset://');
}

/** Resolve site root (`matrix-asset-uri` or numeric asset id) to its public URL. Returns "" on any failure. */
export async function resolveSiteRootAssetUrl(siteRootAssetId: string, info?: DxpComponentInfo): Promise<string> {
    if (!hasSiteRootAssetId(siteRootAssetId)) {
        return '';
    }

    const trimmed = siteRootAssetId.trim();

    try {
        if (isMatrixAssetUri(trimmed)) {
            const resolved = await info?.fns?.resolveUri?.(trimmed);
            const url = typeof resolved?.url === 'string' ? resolved.url.trim() : '';
            if (url) {
                return url;
            }
        }

        const resolveById = info?.fns?.resolveMatrixAssetById;
        if (typeof resolveById === 'function') {
            const raw = await resolveById(trimmed);
            const {url} = squizLinkFieldsFromContentApiAsset(raw);
            if (url) {
                return url;
            }
        }
    } catch {
        return '';
    }

    return '';
}

function emptyPayloadDetail(data: unknown): string {
    return Array.isArray(data) ? 'empty or invalid menu items' : 'response was not an array';
}

export type FetchGeneratedSiteNavigationSuccess = {
    ok: true;
    items: SectionNavigationItem[];
    assetUrl: string;
};

export type FetchGeneratedSiteNavigationFailure = {
    ok: false;
    errorMessage: string;
};

export type FetchGeneratedSiteNavigationResult = FetchGeneratedSiteNavigationSuccess | FetchGeneratedSiteNavigationFailure;

export async function fetchGeneratedSiteNavigation(
    siteRootAssetId: string | undefined,
    info?: DxpComponentInfo,
    options: {fetchImpl?: typeof fetch; maxDepth?: number} = {},
): Promise<FetchGeneratedSiteNavigationResult> {
    if (!hasSiteRootAssetId(siteRootAssetId)) {
        return {ok: false, errorMessage: 'Main navigation: site root asset is not configured'};
    }

    const assetUrl = await resolveSiteRootAssetUrl(siteRootAssetId, info);
    if (!assetUrl) {
        return {
            ok: false,
            errorMessage: `Main navigation: unable to resolve URL for site root asset (${siteRootAssetId.trim()})`,
        };
    }

    const endpoint = buildGeneratedNavigationEndpoint(assetUrl);
    const fetchImpl = options.fetchImpl ?? fetch;
    const maxDepth = options.maxDepth ?? 2;

    try {
        const response = await fetchImpl(endpoint, {
            headers: {Accept: 'application/json'},
        });
        if (!response.ok) {
            return {
                ok: false,
                errorMessage: `Main navigation: HTTP ${response.status} from ${endpoint}`,
            };
        }

        let parsed: unknown;
        try {
            parsed = JSON.parse(await response.text());
        } catch {
            return {
                ok: false,
                errorMessage: `Main navigation: invalid JSON from ${endpoint}`,
            };
        }

        const items = parseGeneratedNavigationTree(parsed, maxDepth);
        if (items.length === 0) {
            return {
                ok: false,
                errorMessage: `Main navigation: no valid items in API response (${emptyPayloadDetail(parsed)})`,
            };
        }

        return {ok: true, items, assetUrl};
    } catch {
        return {
            ok: false,
            errorMessage: `Main navigation: network error fetching ${endpoint}`,
        };
    }
}