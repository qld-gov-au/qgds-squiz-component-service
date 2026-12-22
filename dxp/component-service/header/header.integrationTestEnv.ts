import {afterEach, beforeEach, vi} from 'vitest';

/** Keys merged from `process.env` into component env during integration tests. */
const HEADER_PROCESS_ENV_KEYS = ['BASE_DOMAIN', 'BASE_PATH', 'BASE_URL', 'LOCAL_FUNNELBACK_SUGGEST_URL', 'FUNNELBACK_SUGGEST_UPSTREAM'] as const;

/**
 * Header integration tests use preview JSON fixtures. Clear inherited env so
 * generated navigation fetch is skipped when `siteRootAssetId` is unset.
 */
export function useIsolatedMatrixEnvForHeaderIntegrationTests(): void {
    beforeEach(() => {
        vi.unstubAllEnvs();
        vi.stubEnv('IS_LOCAL', 'false');
        for (const key of HEADER_PROCESS_ENV_KEYS) {
            delete process.env[key];
        }
    });

    afterEach(() => {
        vi.unstubAllEnvs();
    });
}