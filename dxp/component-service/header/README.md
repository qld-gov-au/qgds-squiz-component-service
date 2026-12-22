> Ported from the QGDS source repo. In this kernel repo use `npx vitest run dxp/component-service/header` and `npm run cmp`. Preview fixtures are `example*.data.json` at the component root.

# Header (DXP)

Site header banner and primary navigation for QGDS Bootstrap 5. DXP Edge delivery uses TypeScript (`main.ts`) with markup parity to QGDS Handlebars `header.hbs` and `navbar.hbs`.

## Folder layout

| Path | Contents |
| ---- | -------- |
| Root | `main.ts`, `manifest.json`, `preview.html`, `example*.data.json`, `header.test.ts`, `main.test.ts`, `header.integrationTestEnv.ts` |
| [`lib/`](lib/) | Edge renderers (`renderHeaderBanner.ts`, …), nav fetch/map (`fetchGeneratedSiteNavigation.ts`, `resolveNavbarPayload.ts`, `lineageToNavbar.ts`, …), `types.ts`, colocated `lib/*.test.ts` |
| [`css/`](css/) | `header.scss` |
| [`js/`](js/) | `frontend.js` (site search toggle; primary nav behaviour from QGDS bundle) |

## Current state

| Asset | Status |
| ----- | ------ |
| Banner + brand + search | `lib/renderHeaderBanner.ts`, `lib/renderHeaderBrand.ts`, `lib/renderHeaderSearch.ts`; COA via [`dxp/utils/logo/renderCoaLogo`](../../utils/logo/renderCoaLogo.ts) |
| Primary nav | `lib/fetchGeneratedSiteNavigation.ts` → `lib/lineageToNavbar.ts` → `lib/renderPrimaryNavbar.ts`; or fixture `previewNavigation` in `example*.data.json` |
| Editor | `data-sq-field` on manifest-authored banner/search fields when `info.ctx.editor` or local dev (`isLocalDevRuntime`) |
| `manifest.json` | `0.1.19` — `siteRootAssetId` (`matrix-asset-uri`), `navigation.layout` (`simpleList` \| `megaMenu`), collapsed-by-default sections (primary nav, pre-header, main content, assets, advanced options), five brand previews, `preHeader` SquizLink fields |
| Tests | `header.test.ts`, `main.test.ts`, `lib/*.test.ts` (see folder); integration tests isolate env via `header.integrationTestEnv.ts` |

When generated navigation fails or is unset, the **banner** still renders; `renderPrimaryNavbar` emits a hidden `<pre data-cmp-error>` when the nav list is empty and an error message was recorded.

## Brand layout (`brandLayout`)

Editors choose a Queensland Health brand architecture layout in the manifest. **Lockup fields are conditional** on `brandLayout` (JSON Schema `allOf` in `manifest.json`). Changing the quick option updates which inputs appear.

`brandLayout` controls **which lockup fields exist** and **pre-header and main banner palette classes** — neither palette is editor-configurable. Render applies the prescribed classes per layout via `lib/resolveBrandPalettes.ts`. Named manifest previews (`default`, `subBrand`, `coBrand`, `endorsed`, `standAlone`) map to `example*.data.json`.

References: [Brand guidelines](https://www.design-system.health.qld.gov.au/brand-foundations/brand-guidelines), [Brand architecture](https://www.design-system.health.qld.gov.au/brand-foundations/brand-architecture).

| `brandLayout` | Pre-header / main palette (fixed in code) | Main lockup inputs (editor) | Render (primary) |
| ------------- | ---------------------------------------- | --------------------------- | ---------------- |
| `masterBrand` | pre `dark`, main `default` | None (COA only) | `coa-master-brand` SVG |
| `subBrand` | pre `dark`, main `default` | `secondaryLockupType` → text or `secondaryLogo` | Stacked COA + secondary |
| `coBrand` | pre `default`, main `dark` | Site title + subline | Stacked COA + title block |
| `endorsedBrand` | pre `default`, main `dark-alt` | Primary + secondary `SquizImage` | Images or COA fallback |
| `standaloneBrand` | pre `dark-alt`, main `default` | Primary `SquizImage`, optional secondary | Agency logo |

Render-time enforcement: `lib/resolveBrandContent.ts`, `lib/resolveBrandPalettes.ts`, `lib/renderHeaderBrand.ts`.

## Primary navigation

### Site root asset (`siteRootAssetId`)

Editors pick the **site root** Matrix asset (`format: matrix-asset-uri` in the manifest). At render time:

1. Resolve public URL via `info.fns.resolveUri` (URI) or `info.fns.resolveMatrixAssetById` (legacy numeric id string).
2. `GET {url}?SQ_DESIGN_NAME=generate-site-navigation` (unauthenticated JSON array).
3. Parse `[{ id, url, title, children }]`, cap depth to **hub + one child level** (`lib/fetchGeneratedSiteNavigation.ts`).
4. Map to QGDS navbar shape with `lib/lineageToNavbar.ts` (prepends Home, applies `navigation.layout`).

Failures surface as a hidden `<pre data-cmp-error>` in the markup.

### Layout (`navigation.layout`)

| Field | Purpose |
| ----- | ------- |
| `navigation.layout` | `simpleList` (default) or `megaMenu` — dropdown markup in `lib/renderPrimaryNavbar.ts` / `lib/lineageToNavbar.ts` |

Mega menu shows **at most nine** child links per hub; excess children get a **View more** link to the hub URL. Descriptions in mega menu come only from the generate-site-navigation payload (no Content API metadata enrichment).

### Preview fixtures

`previewNavigation` and `navbarMetadata` on `input` are **not** in the manifest schema. They exist in `example.data.json` (and other `example*.data.json`) for Vitest and Storybook-style checks only.

## Pre-header links (`SquizLink`)

Manifest fields (see `manifest.json`):

| Field | Type |
| ----- | ---- |
| `preHeader.globalLink` | `SquizLink` (render defaults when unset: `lib/resolvePreHeaderGlobalLink.ts`) |
| `preHeader.actions[].dropdown.link` | `SquizLink` when `dropdown.type` is `none` |
| `preHeader.actions[].dropdown.type` | `none`, `list`, `html`, or `form` |
| `preHeader.actions[].dropdown.items[]` / `viewMore` | `SquizLink` when `type` is `list` |
| `preHeader.actions[].dropdown.HTMLContent` | `multi-line` when `type` is `html` or `form` |

### HTML / form dropdown markup (XSS)

When `dropdown.type` is **`html`** or **`form`**, [`lib/renderPreHeader.ts`](lib/renderPreHeader.ts) outputs `dropdown.HTMLContent` **without** [`xssSafeContent`](../../utils/xss.js) — trusted author HTML in Matrix.

**Resolution in `main.ts`:** [`lib/resolveHeaderSquizLinks.ts`](lib/resolveHeaderSquizLinks.ts) resolves `preHeader` SquizLinks and `mainContent.url` via [`resolveSquizLink`](../../utils/squizLink.ts) (`info.fns.resolveMatrixAssetById`) before render.

### Preview data vs Matrix input

| Source | Used by |
| ------ | ------- |
| Matrix / `cmp` field UI | `main(input, info)` at render time (authoritative in production) |
| `example*.data.json` | Vitest, manifest `previews`; may include `previewNavigation` / `navbarMetadata` |

Manifest **default** preview: `example.dxp.data.json` (slim DXP dev fixture).

## Parity checklist (DXP)

| Check | DXP preview key |
| ----- | ---------------- |
| Master brand + search + pre-header | `default` (`example.dxp.data.json`) |
| Sub-brand | `subBrand` |
| Co-brand | `coBrand` |
| Endorsed | `endorsed` |
| Stand-alone | `standAlone` |
| Primary navbar | Live: `siteRootAssetId` + generate-site-navigation; local: fixture `previewNavigation` when `IS_LOCAL` |

## Environment

Declared on header `manifest.json` `environment`. For `npm run cmp` / dev-ui, copy values into repo [`.env`](../../../../.env) (never commit secrets).

| Variable | Purpose |
| -------- | ------- |
| `BASE_DOMAIN` / `BASE_PATH` / `BASE_URL` | Site context (home URL helpers, optional) |
| `IS_LOCAL` | When true and preview JSON includes `previewNavigation`, fixture nav only — no generate-site-navigation fetch |
| `LOCAL_FUNNELBACK_SUGGEST_URL` | Browser autosuggest URL when `IS_LOCAL` |
| `FUNNELBACK_SUGGEST_UPSTREAM` | Local Funnelback proxy upstream — see [matrix README](../../utils/matrix/README.md) |

**Site search** (`assets.siteSearch`): `enabled`, `searchResultsUrl`, `autosuggestUrl`, `collection`, `profile`, `numRanks`, `tiers`. Search UI uses shared search input helpers under `dxp/utils/searchInput/`.

### Primary nav resolution order

[`resolveNavbarPayload`](lib/resolveNavbarPayload.ts):

1. **`IS_LOCAL` + `previewNavigation` on input** — fixture nav only (`npm run cmp` with `example.data.json`-style payloads).
2. **`siteRootAssetId` set** — `fetchGeneratedSiteNavigation`; on failure, empty nav + `navError` for hidden `<pre data-cmp-error>`.
3. **`previewNavigation` on input** (non-local tests without site root).
4. **Empty nav** + configuration error message.

Restart **`npm run cmp`** after changing `manifest.json`, environment keys, or `example*.data.json`.

## Preview

- **DXP:** `npm run cmp` — component `header`. [`preview.html`](preview.html) loads the public QGDS CDN for `qld.bootstrap.css` / `qld.bootstrap.min.js`.
- **Tests:** `npx vitest run dxp/component-service/header`

## Related docs

- [Component Service — SquizLink](https://docs.squiz.net/component-service/latest/input-types/input-type-squiz-link.html)
- [Component Service — context asset ID](https://docs.squiz.net/component-service/latest/utilities/context-assetid.html)
- [docs/CODING_STANDARDS.md](../../../../docs/CODING_STANDARDS.md) (if present in your checkout)
- [matrix utils README](../../utils/matrix/README.md)