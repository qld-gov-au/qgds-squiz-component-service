import type {HeaderInput, NavigationLayout} from './types';

export function resolveNavigationLayout(input?: HeaderInput): NavigationLayout {
    return input?.navigation?.layout === 'megaMenu' ? 'megaMenu' : 'simpleList';
}
