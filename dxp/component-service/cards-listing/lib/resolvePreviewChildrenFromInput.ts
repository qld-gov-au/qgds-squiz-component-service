import type {NavigationCardItem} from '../../../utils/matrix/siteLineage/types.js';
import type {CardListingInput} from '../types.js';

function isPreviewChild(value: unknown): value is NavigationCardItem {
    if (!value || typeof value !== 'object') {
        return false;
    }
    const item = value as NavigationCardItem;
    return typeof item.title === 'string' && typeof item.url === 'string';
}

/** Manifest preview fixture cards from `example*.data.json` (not manifest schema). */
export function resolvePreviewChildrenFromInput(input?: CardListingInput | null): NavigationCardItem[] | null {
    const children = input?.previewChildren;
    if (!Array.isArray(children) || children.length === 0) {
        return null;
    }

    const normalized = children
        .filter(isPreviewChild)
        .map((item, index) => ({
            id: String(item.id ?? `preview-${index + 1}`).trim() || `preview-${index + 1}`,
            title: item.title.trim(),
            url: item.url.trim(),
            ...(item.description?.trim() ? {description: item.description.trim()} : {}),
        }))
        .filter((item) => item.title !== '' && item.url !== '');

    return normalized.length > 0 ? normalized : null;
}