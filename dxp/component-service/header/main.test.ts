import {beforeEach, describe, expect, it, vi} from 'vitest';

vi.mock('./lib/fetchGeneratedSiteNavigation', () => ({
    hasSiteRootAssetId: (value: unknown) => typeof value === 'string' && value.trim() !== '',
    fetchGeneratedSiteNavigation: vi.fn(),
}));

vi.mock('../../utils/matrix/siteLineage/index', () => ({
    resolveHeaderHomeUrl: vi.fn(() => '/'),
}));

import {fetchGeneratedSiteNavigation} from './lib/fetchGeneratedSiteNavigation';
import HeaderComponent from './main';
import masterBrandData from './example.data.json';
import {HeaderInput} from './lib/types';

const navUri = 'matrix-asset://apiIdentifier/45049';

describe('Header main (production nav)', () => {
    beforeEach(() => {
        vi.mocked(fetchGeneratedSiteNavigation).mockReset();
        vi.mocked(fetchGeneratedSiteNavigation).mockResolvedValue({
            ok: true,
            items: [],
            assetUrl: 'https://example.com/site',
        });
    });

    it('renders preview primary nav from fixture when matrix info is omitted', async () => {
        const rendered = await HeaderComponent.main(masterBrandData as HeaderInput);

        expect(rendered).toContain('id="main-nav"');
        expect(rendered).toContain('Simple list');
        expect(fetchGeneratedSiteNavigation).not.toHaveBeenCalled();
    });

    it('renders silent error when navigation asset is unset and preview is absent', async () => {
        const rendered = await HeaderComponent.main(
            {
                brandLayout: 'masterBrand',
            },
            {env: {BASE_DOMAIN: 'https://example.com'}},
        );

        expect(rendered).toContain('data-cmp-error');
        expect(rendered).toContain('site root asset is not configured');
    });

    it('renders author preHeader.globalLink without preview fixture spread', async () => {
        const rendered = await HeaderComponent.main(
            {
                brandLayout: 'masterBrand',
                hasDeliveringForQLDLogo: false,
                preHeader: {
                    globalLink: {
                        text: 'Agency home',
                        url: 'https://agency.example/home',
                    },
                },
                mainContent: {
                    url: {url: 'https://agency.example', target: '_self'},
                },
            },
            {
                env: {
                    API_IDENTIFIER: 'token',
                    BASE_DOMAIN: 'https://example.com',
                    BASE_PATH: '/site',
                },
            },
        );

        expect(rendered).toContain('href="https://agency.example/home"');
        expect(rendered).toContain('Agency home');
        expect(rendered).not.toContain('www.qld.gov.au');
    });

    it('renders generated primary nav when navigation asset is configured', async () => {
        vi.mocked(fetchGeneratedSiteNavigation).mockResolvedValueOnce({
            ok: true,
            items: [
                {
                    id: '470',
                    title: 'Alerts and Restrictions',
                    url: '/alerts-and-restrictions',
                    children: [],
                },
            ],
            assetUrl: 'https://example.com/site',
        });

        const rendered = await HeaderComponent.main(
            {
                ...masterBrandData,
                siteRootAssetId: navUri,
            } as HeaderInput,
            {env: {BASE_DOMAIN: 'https://example.com'}},
        );

        expect(fetchGeneratedSiteNavigation).toHaveBeenCalled();
        expect(rendered).toContain('Alerts and Restrictions');
        expect(rendered).not.toContain('Simple list');
    });

    it('renders Home-only primary nav when generated hubs are empty', async () => {
        const rendered = await HeaderComponent.main(
            {
                brandLayout: 'masterBrand',
                siteRootAssetId: navUri,
            } as HeaderInput,
            {env: {BASE_DOMAIN: 'https://example.com'}},
        );

        expect(rendered).toContain('role="banner"');
        expect(rendered).toContain('qld-icon-home');
    });
});