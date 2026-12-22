import type {BrandLayout, HeaderInput} from './types';

export function resolveBrandLayout(input: HeaderInput): BrandLayout | null {
    return input.brandLayout ?? null;
}
