import {resolveCtxPageUrl} from '../../../utils/matrix/pageUrl/index';
import {resolveHeaderHomeUrl} from '../../../utils/matrix/siteLineage/index';
import {fetchGeneratedSiteNavigation, hasSiteRootAssetId} from './fetchGeneratedSiteNavigation';
import {lineageToNavbar} from './lineageToNavbar';
import {resolveNavigationLayout} from './resolveHeaderNavigationConfig';
import {isLocalDevRuntime} from '../../../utils/matrix/localDevRuntime.js';
import {resolvePreviewNavigationFromInput} from './resolvePreviewNavigationFromInput';
import type {DxpComponentInfo} from '../../../utils/matrix/siteLineage/types';
import type {NavbarMetadata, NavbarNavigationItem} from './navbarTypes';
import type {HeaderInput} from './types';

export interface ResolvedNavbarPayload {
    navigation: NavbarNavigationItem[];
    metadata: NavbarMetadata;
    navError?: string;
}

const DEFAULT_METADATA: NavbarMetadata = {
    alternativeColor: false,
    verticalOrientation: false,
    navbarBrandName: 'Menu',
};

/** Manifest preview JSON on `dev:dxp` — use fixture `previewNavigation`, not live fetch. */
function shouldUseManifestPreviewNavigation(info?: DxpComponentInfo, input?: HeaderInput): boolean {
    if (!isLocalDevRuntime(info)) {
        return false;
    }
    return Boolean(resolvePreviewNavigationFromInput(input));
}

async function resolveGeneratedNavbarPayload(info?: DxpComponentInfo, input?: HeaderInput): Promise<ResolvedNavbarPayload> {
    const siteRootAssetId = input?.siteRootAssetId?.trim() || undefined;
    const fetched = await fetchGeneratedSiteNavigation(siteRootAssetId, info);

    if (!fetched.ok) {
        return {
            navigation: [],
            metadata: DEFAULT_METADATA,
            navError: fetched.errorMessage,
        };
    }

    const navigationLayout = resolveNavigationLayout(input);
    const currentPageUrl = resolveCtxPageUrl(info);
    const homeUrl = resolveHeaderHomeUrl(info) || fetched.assetUrl;
    const navigation = lineageToNavbar(fetched.items, {
        currentPageUrl,
        homeUrl,
        navigationLayout,
    });

    return {
        navigation,
        metadata: DEFAULT_METADATA,
    };
}

/**
 * Primary nav: local manifest previews use fixture `previewNavigation` on `input`.
 * Otherwise fetch generate-site-navigation from the navigation asset, then preview fields, then empty nav.
 */
export async function resolveNavbarPayload(info?: DxpComponentInfo, input?: HeaderInput): Promise<ResolvedNavbarPayload> {
    const preview = resolvePreviewNavigationFromInput(input);
    if (preview && shouldUseManifestPreviewNavigation(info, input)) {
        return {
            navigation: preview.navigation,
            metadata: preview.metadata,
        };
    }

    if (hasSiteRootAssetId(input?.siteRootAssetId)) {
        return resolveGeneratedNavbarPayload(info, input);
    }

    if (preview) {
        return {
            navigation: preview.navigation,
            metadata: preview.metadata,
        };
    }

    return {
        navigation: [],
        metadata: DEFAULT_METADATA,
        navError: 'Main navigation: site root asset is not configured',
    };
}