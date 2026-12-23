# Component Cleanup & `BASE_DOMAIN` Removal Plan

Audit of `dxp/component-service/*` based on recent changes to `header`, `breadcrumbs`, `footer`, and `cards-listing`, plus the migration away from `BASE_DOMAIN` in Production in favour of `info.ctx.url`.

Each section below is scoped for its own git branch and includes a copy-pasteable prompt to execute the change cleanly.

---

## Execution Order

1. **Prerequisite (merge first):** [Shared Matrix Utils (`dxp/utils/matrix/`)](#1-shared-matrix-utils-dxputilsmatrix)
2. **Components (can be done in any order once #1 is merged):**
   - [2. `sidenav`](#2-sidenav)
   - [3. `banner`](#3-banner)
   - [4. `page-title`](#4-page-title)
   - [5. `page-last-updated`](#5-page-last-updated)
   - [6. `cards-listing`](#6-cards-listing)
   - [7. `footer`](#7-footer)
   - [8. `header`](#8-header)
   - [9. `breadcrumbs`](#9-breadcrumbs)
   - [10. Static components (optional low-priority cleanup)](#10-static-components-optional-low-priority-cleanup)
3. **Production cutover:** [Removing `BASE_DOMAIN` from Production](#production-cutover-checklist)

---

## 1. Shared Matrix Utils (`dxp/utils/matrix/`)

**Suggested branch:** `feat/matrix-utils-ctx-url-and-children-urls`

### Changes Needed
- `dxp/utils/matrix/pageUrl/pageUrl.ts`:
  - Update `resolveContentApiUrlResolutionBase(info)` to prefer `resolveCtxPageUrl(info)` (`info.ctx.url`) **first**, falling back to `BASE_DOMAIN` and then `MX_API` origin when `info.ctx.url` is absent (e.g. local dev).
  - Update `resolveMatrixServiceBase(info)` to fall back to `originFromPageUrl(resolveCtxPageUrl(info))` when `BASE_DOMAIN` is unset and `BASE_PATH` is configured.
  - Keep `BASE_DOMAIN` / `BASE_URL` working as local `.env` fallbacks so local dev (`resolveLocalAmapiConfig`, `npm run cmp`) is unaffected.
- `dxp/utils/matrix/siteLineage/headerNavUrlPrefix.ts`:
  - Update `resolveHeaderHomeUrl(info)` to inspect `resolveCtxPageUrl(info)` (same pattern as `resolveHeaderNavUrlPrefix`) rather than relying solely on `env.BASE_DOMAIN`, so Matrix staging mount detection still works without `BASE_DOMAIN`.
- `dxp/utils/matrix/siteLineage/fetchSiteLineage.ts`:
  - Pass `data: 'urls'` in `buildSectionChildrenContentApiUrl(...)` calls inside `fetchSectionChildrenTree` and `fetchDirectChildrenPayload` so `/assets/:id/children` returns authoritative URLs from Matrix Content API (matching the `cards-listing` fix in `294eba1`).
- Update unit tests in:
  - `dxp/utils/matrix/pageUrl/pageUrl.spec.ts`
  - `dxp/utils/matrix/siteLineage/headerNavUrlPrefix.spec.ts`
  - `dxp/utils/matrix/siteLineage/fetchSiteLineage.spec.ts`

### Prompt
```text
We are preparing to remove BASE_DOMAIN from the Production DXP environment and rely on info.ctx.url as the primary base URL source, while keeping BASE_DOMAIN as a local dev fallback.

Update the shared Matrix utilities in dxp/utils/matrix/:
1. In dxp/utils/matrix/pageUrl/pageUrl.ts:
   - Update resolveContentApiUrlResolutionBase(info) to prefer info.ctx.url (via resolveCtxPageUrl) first, and fall back to BASE_DOMAIN and then MX_API origin when no page URL is present.
   - Update resolveMatrixServiceBase(info) to fall back to the origin from resolveCtxPageUrl(info) when BASE_DOMAIN is unset.
2. In dxp/utils/matrix/siteLineage/headerNavUrlPrefix.ts:
   - Update resolveHeaderHomeUrl(info) to also inspect resolveCtxPageUrl(info) (like resolveHeaderNavUrlPrefix does) so staging mount detection works when BASE_DOMAIN is unset.
3. In dxp/utils/matrix/siteLineage/fetchSiteLineage.ts:
   - Pass data: 'urls' in buildSectionChildrenContentApiUrl calls inside fetchSectionChildrenTree and fetchDirectChildrenPayload so /assets/:id/children returns child URLs directly from the Content API.
4. Update and run all unit tests under dxp/utils/matrix/ (npx vitest run dxp/utils/matrix) to cover the new precedence and data=urls behaviour.
```

---

## 2. `sidenav`

**Suggested branch:** `fix/sidenav-local-preview-and-env-cleanup`

### Changes Needed
- `dxp/component-service/sidenav/main.js`:
  - Import `isLocalDevRuntime` from `../../utils/matrix/localDevRuntime.js` and include it in preview detection (`const isPreview = !componentUtilities || editMode || isLocalDevRuntime(componentUtilities);`) so local dev (`IS_LOCAL=true`) renders `preview-navigation.json` instead of `""`.
- `dxp/component-service/sidenav/manifest.json`:
  - Remove redundant/unused env keys: `BASE_DOMAIN`, `BASE_URL`, `AMAPI_TOKEN`, `AMAPI_CACHE_TTL_WEEKS`, `AMAPI_DISK_CACHE`.
  - Keep `API_IDENTIFIER`, `BASE_PATH`, `MX_API`, `BEARER_AUTH`, `IS_LOCAL`.
  - Bump `version` (`0.1.2` → `0.1.3`).
- `dxp/01_compilers/manifests.json`:
  - Update `"qgds-bs5/sidenav/0.1.2"` → `"qgds-bs5/sidenav/0.1.3"`.
- `dxp/component-service/sidenav/README.md`:
  - Refresh stale source-repo references (`src/components/`, `preview.data*.json`, `dev:dxp`) to match this repo (`dxp/component-service/sidenav`, `example.data.json`, `npm run cmp`, `npx vitest run dxp/component-service/sidenav`).
- `dxp/component-service/sidenav/main.test.js`:
  - Add/update test coverage for `IS_LOCAL=true` preview rendering and running without `BASE_DOMAIN`.

### Prompt
```text
Clean up dxp/component-service/sidenav to match the recent breadcrumbs/cards-listing conventions and remove BASE_DOMAIN from its manifest:
1. In dxp/component-service/sidenav/main.js, import isLocalDevRuntime from ../../utils/matrix/localDevRuntime.js and include isLocalDevRuntime(componentUtilities) in the preview fallback check when no assetId is present.
2. In dxp/component-service/sidenav/manifest.json, remove redundant environment keys (BASE_DOMAIN, BASE_URL, AMAPI_TOKEN, AMAPI_CACHE_TTL_WEEKS, AMAPI_DISK_CACHE) and bump version from 0.1.2 to 0.1.3.
3. Update dxp/01_compilers/manifests.json to qgds-bs5/sidenav/0.1.3.
4. Refresh dxp/component-service/sidenav/README.md to remove stale QGDS source repo references (src/components/, preview.data*.json, dev:dxp) and reflect the cleaned-up environment keys.
5. Add unit test coverage in dxp/component-service/sidenav/main.test.js for IS_LOCAL=true preview fallback and verify with npx vitest run dxp/component-service/sidenav.
```

---

## 3. `banner`

**Suggested branch:** `chore/banner-env-cleanup-collapse-and-docs`

### Changes Needed
- `dxp/component-service/banner/main.js`:
  - Replace manual `Boolean(resolveCtxAssetId(componentUtilities) || resolveCtxPageUrl(componentUtilities))` with the shared `hasPlacementContext(componentUtilities)` from `../../utils/matrix/pageUrl/index.ts`.
- `dxp/component-service/banner/manifest.json`:
  - Remove redundant environment keys: `BASE_DOMAIN`, `BASE_URL`, `AMAPI_TOKEN`, `AMAPI_CACHE_TTL_WEEKS`, `AMAPI_DISK_CACHE`.
  - Keep `API_IDENTIFIER`, `BASE_PATH`, `MX_API`, `BEARER_AUTH`, `API_HOME_PATHS`, `IS_LOCAL`.
  - Add `"ui:metadata": { "collapsedByDefault": true }` to object sections (`generalSettings`, `bannerImageField`; optionally `textContent` or leave `textContent` expanded since `title` is required).
  - Bump `version` (`0.1.0` → `0.1.1`).
- `dxp/01_compilers/manifests.json`:
  - Update `"qgds-bs5/banner/0.1.0"` → `"qgds-bs5/banner/0.1.1"`.
- `dxp/component-service/banner/README.md`:
  - Refresh stale source-repo references (`src/components/`, `preview.data*.json`, `dev:dxp`) and document collapsed sections and cleaned-up environment keys.

### Prompt
```text
Clean up dxp/component-service/banner to match the recent breadcrumbs/footer/header conventions and remove BASE_DOMAIN from its manifest:
1. In dxp/component-service/banner/main.js, replace the manual resolveCtxAssetId/resolveCtxPageUrl placement check with hasPlacementContext(componentUtilities) from ../../utils/matrix/pageUrl/index.ts.
2. In dxp/component-service/banner/manifest.json:
   - Remove redundant environment keys: BASE_DOMAIN, BASE_URL, AMAPI_TOKEN, AMAPI_CACHE_TTL_WEEKS, AMAPI_DISK_CACHE.
   - Add "ui:metadata": { "collapsedByDefault": true } to generalSettings and bannerImageField (keep textContent expanded since title is required).
   - Bump version from 0.1.0 to 0.1.1.
3. Update dxp/01_compilers/manifests.json to qgds-bs5/banner/0.1.1.
4. Refresh dxp/component-service/banner/README.md to remove stale QGDS source repo paths (src/components/, preview.data*.json, dev:dxp).
5. Run npx vitest run dxp/component-service/banner to verify all tests pass.
```

---

## 4. `page-title`

**Suggested branch:** `chore/page-title-remove-base-domain-and-refresh-docs`

### Changes Needed
- `dxp/component-service/page-title/manifest.json`:
  - Remove `BASE_DOMAIN` from `environment`.
  - Bump `version` (`0.1.1` → `0.1.2`).
- `dxp/01_compilers/manifests.json`:
  - Update `"qgds-bs5/page-title/0.1.1"` → `"qgds-bs5/page-title/0.1.2"`.
- `dxp/component-service/page-title/main.test.ts`:
  - Remove `BASE_DOMAIN` from test fixture env and pass `ctx.url` (e.g. `https://example.test/some-page`) to verify Production behaviour without `BASE_DOMAIN`.
- `dxp/component-service/page-title/README.md`:
  - Refresh stale source-repo references (`src/components/`, `dev:dxp`).

### Prompt
```text
Update dxp/component-service/page-title to remove BASE_DOMAIN and refresh stale docs:
1. In dxp/component-service/page-title/manifest.json, remove BASE_DOMAIN from environment and bump version from 0.1.1 to 0.1.2.
2. Update dxp/01_compilers/manifests.json to qgds-bs5/page-title/0.1.2.
3. Update dxp/component-service/page-title/main.test.ts to resolve the base URL from ctx.url instead of BASE_DOMAIN.
4. Refresh dxp/component-service/page-title/README.md to remove stale src/components/ and dev:dxp references.
5. Run npx vitest run dxp/component-service/page-title to verify all tests pass.
```

---

## 5. `page-last-updated`

**Suggested branch:** `chore/page-last-updated-remove-base-domain-and-refresh-docs`

### Changes Needed
- `dxp/component-service/page-last-updated/manifest.json`:
  - Remove `BASE_DOMAIN` from `environment`.
  - Bump `version` (`0.2.1` → `0.2.2`).
- `dxp/01_compilers/manifests.json`:
  - Update `"qgds-bs5/page-last-updated/0.2.1"` → `"qgds-bs5/page-last-updated/0.2.2"`.
- `dxp/component-service/page-last-updated/main.test.ts`:
  - Remove `BASE_DOMAIN` from test fixture env and supply `ctx.url` so tests verify `resolveContentApiUrlResolutionBase` and `resolveContentApiBase` work without `BASE_DOMAIN`.
- `dxp/component-service/page-last-updated/README.md`:
  - Refresh stale source-repo references (`src/components/`, `dev:dxp`).

### Prompt
```text
Update dxp/component-service/page-last-updated to remove BASE_DOMAIN and refresh stale docs:
1. In dxp/component-service/page-last-updated/manifest.json, remove BASE_DOMAIN from environment and bump version from 0.2.1 to 0.2.2.
2. Update dxp/01_compilers/manifests.json to qgds-bs5/page-last-updated/0.2.2.
3. Update dxp/component-service/page-last-updated/main.test.ts to use ctx.url instead of BASE_DOMAIN.
4. Refresh dxp/component-service/page-last-updated/README.md to remove stale src/components/ and dev:dxp references.
5. Run npx vitest run dxp/component-service/page-last-updated to verify all tests pass.
```

---

## 6. `cards-listing`

**Suggested branch:** `chore/cards-listing-env-cleanup-and-manifest-sync`

### Changes Needed
- `dxp/component-service/cards-listing/manifest.json`:
  - Remove redundant/unused environment keys: `BASE_DOMAIN`, `BASE_PATH`, `BASE_URL`, `AMAPI_TOKEN`, `AMAPI_CACHE_TTL_WEEKS` (note: `resolveChildCards.ts` already uses `info.ctx.url` origin directly).
  - Keep `API_IDENTIFIER`, `MX_API`, `BEARER_AUTH`, `IS_LOCAL`.
  - Bump `version` (`0.2.4` → `0.2.5`).
- `dxp/01_compilers/manifests.json`:
  - Fix the existing version mismatch (`"qgds-bs5/cards-listing/0.2.2"` → `"qgds-bs5/cards-listing/0.2.5"`).
- `dxp/component-service/cards-listing/README.md`:
  - Refresh remaining stale `src/components/` and `dev:dxp` references.

### Prompt
```text
Clean up dxp/component-service/cards-listing environment keys, compiler manifest version, and stale docs:
1. In dxp/component-service/cards-listing/manifest.json, remove redundant environment keys (BASE_DOMAIN, BASE_PATH, BASE_URL, AMAPI_TOKEN, AMAPI_CACHE_TTL_WEEKS) since resolveChildCards already derives base_url from info.ctx.url, and bump version from 0.2.4 to 0.2.5.
2. Update dxp/01_compilers/manifests.json from qgds-bs5/cards-listing/0.2.2 to qgds-bs5/cards-listing/0.2.5.
3. Refresh dxp/component-service/cards-listing/README.md to remove remaining src/components/ and dev:dxp references.
4. Run npx vitest run dxp/component-service/cards-listing to verify all tests pass.
```

---

## 7. `footer`

**Suggested branch:** `chore/footer-remove-unused-env-keys`

### Changes Needed
- `dxp/component-service/footer/manifest.json`:
  - Remove unused `environment` keys (`BASE_DOMAIN`, `BASE_URL`, `MX_API`, `BEARER_AUTH`, `AMAPI_TOKEN`, `AMAPI_CACHE_TTL_WEEKS`) — `footer` only resolves SquizLinks via `info.fns.resolveMatrixAssetById` (`dxp/utils/squizLink.ts`) and makes no Content API or AMAPI calls.
  - Bump `version` (`0.1.1` → `0.1.2`).
- `dxp/01_compilers/manifests.json`:
  - Update `"qgds-bs5/footer/0.1.1"` → `"qgds-bs5/footer/0.1.2"`.
- `dxp/component-service/footer/README.md`:
  - Remove stale `BASE_DOMAIN` / `MX_API` / `AMAPI_TOKEN` environment documentation and clarify that Matrix asset links resolve via `info.fns.resolveMatrixAssetById`.

### Prompt
```text
Clean up unused environment variables in dxp/component-service/footer:
1. Verify that dxp/component-service/footer only resolves SquizLinks via info.fns.resolveMatrixAssetById (dxp/utils/squizLink.ts) and does not read any component environment variables.
2. In dxp/component-service/footer/manifest.json, remove the unused environment array (BASE_DOMAIN, BASE_URL, MX_API, BEARER_AUTH, AMAPI_TOKEN, AMAPI_CACHE_TTL_WEEKS) and bump version from 0.1.1 to 0.1.2.
3. Update dxp/01_compilers/manifests.json to qgds-bs5/footer/0.1.2.
4. Update dxp/component-service/footer/README.md to remove the stale BASE_DOMAIN / Content API / AMAPI environment section.
5. Run npx vitest run dxp/component-service/footer to verify all tests pass.
```

---

## 8. `header`

**Suggested branch:** `chore/header-remove-base-domain-env`

### Changes Needed
- `dxp/component-service/header/manifest.json`:
  - Remove `BASE_DOMAIN`, `BASE_PATH`, `BASE_URL` from `environment` (primary nav now uses `generate-site-navigation` via `info.fns.resolveUri` / `resolveMatrixAssetById`, and `resolveHeaderHomeUrl` uses `info.ctx.url` after Branch #1).
  - Keep `IS_LOCAL`, `LOCAL_FUNNELBACK_SUGGEST_URL`, `FUNNELBACK_SUGGEST_UPSTREAM`.
  - Bump `version` (`0.1.19` → `0.1.20`).
- `dxp/01_compilers/manifests.json`:
  - Update `"qgds-bs5/header/0.1.19"` → `"qgds-bs5/header/0.1.20"`.
- `dxp/component-service/header/main.test.ts`:
  - Update tests passing `{env: {BASE_DOMAIN: 'https://example.com'}}` to pass `ctx: {url: 'https://example.com/...'}` instead.
- `dxp/component-service/header/README.md`:
  - Remove `BASE_DOMAIN` / `BASE_PATH` / `BASE_URL` from the environment table.

### Prompt
```text
Remove BASE_DOMAIN, BASE_PATH, and BASE_URL from dxp/component-service/header now that primary nav uses generate-site-navigation and home URL resolution uses info.ctx.url:
1. In dxp/component-service/header/manifest.json, remove BASE_DOMAIN, BASE_PATH, and BASE_URL from environment (keep IS_LOCAL, LOCAL_FUNNELBACK_SUGGEST_URL, FUNNELBACK_SUGGEST_UPSTREAM) and bump version from 0.1.19 to 0.1.20.
2. Update dxp/01_compilers/manifests.json to qgds-bs5/header/0.1.20.
3. Update dxp/component-service/header/main.test.ts to supply ctx.url instead of env.BASE_DOMAIN where appropriate.
4. Update dxp/component-service/header/README.md to remove BASE_DOMAIN / BASE_PATH / BASE_URL from the environment table.
5. Run npx vitest run dxp/component-service/header to verify all tests pass.
```

---

## 9. `breadcrumbs`

**Suggested branch:** `chore/breadcrumbs-remove-base-domain-env`

### Changes Needed
- `dxp/component-service/breadcrumbs/manifest.json`:
  - Remove `BASE_DOMAIN` from `environment` (keep `API_IDENTIFIER`, `BASE_PATH`, `MX_API`, `BEARER_AUTH`, `API_HOME_PATHS`, `IS_LOCAL`).
  - Bump `version` (`0.1.1` → `0.1.2`).
- `dxp/01_compilers/manifests.json`:
  - Update `"qgds-bs5/breadcrumbs/0.1.1"` → `"qgds-bs5/breadcrumbs/0.1.2"`.
- `dxp/component-service/breadcrumbs/main.test.ts`:
  - Ensure tests cover resolving breadcrumbs with `ctx.url` and no `BASE_DOMAIN`.

### Prompt
```text
Remove BASE_DOMAIN from dxp/component-service/breadcrumbs:
1. In dxp/component-service/breadcrumbs/manifest.json, remove BASE_DOMAIN from environment and bump version from 0.1.1 to 0.1.2.
2. Update dxp/01_compilers/manifests.json to qgds-bs5/breadcrumbs/0.1.2.
3. Ensure dxp/component-service/breadcrumbs/main.test.ts verifies breadcrumb resolution using ctx.url with no BASE_DOMAIN set.
4. Run npx vitest run dxp/component-service/breadcrumbs dxp/utils/matrix/siteLineage/resolveBreadcrumbs.spec.ts to verify all tests pass.
```

---

## 10. Static Components (Optional Low-Priority Cleanup)

**Suggested branch:** `chore/static-components-collapse-and-docs` (or split per component if preferred)

### Changes Needed
- Add `"ui:metadata": { "collapsedByDefault": true }` to secondary object sections where helpful:
  - `dxp/component-service/tabs/manifest.json` (`tabsSettings`)
  - `dxp/component-service/link-columns/manifest.json` (`linkColumnSettings`)
  - `dxp/component-service/table/manifest.json` (`captionOptions`)
- Refresh stale `dev:dxp` references in:
  - `dxp/component-service/nested-content/README.md`
  - `dxp/component-service/raw-code/README.md`
- Bump manifest versions and sync `dxp/01_compilers/manifests.json` for any component whose `manifest.json` changes.

### Prompt
```text
Do a small consistency pass on the remaining static components in dxp/component-service/:
1. Add "ui:metadata": { "collapsedByDefault": true } to tabsSettings in tabs/manifest.json, linkColumnSettings in link-columns/manifest.json, and captionOptions in table/manifest.json, bumping their manifest versions and syncing dxp/01_compilers/manifests.json.
2. Refresh stale dev:dxp references in nested-content/README.md and raw-code/README.md to use npm run cmp.
3. Run npx vitest run dxp/component-service/tabs dxp/component-service/link-columns dxp/component-service/table dxp/component-service/nested-content dxp/component-service/raw-code.
```

---

## Production Cutover Checklist

After branches **1–9** are merged and deployed to Production:

- [ ] Confirm all 8 component versions in Production match `dxp/01_compilers/manifests.json`.
- [ ] Smoke-test each dynamic component on a Production page with `BASE_DOMAIN` removed from the Production component-set environment:
  - `header` (brand home link, primary nav via `generate-site-navigation`, autosuggest)
  - `breadcrumbs` (lineage trail on nested page, empty on homepage)
  - `banner` (with `showBreadcrumbs` enabled and Matrix CTA links)
  - `sidenav` (section tree with sibling & child links)
  - `cards-listing` (`current` and `custom` root, `name` and `name-and-description`)
  - `page-title` (placed page `<h1>`)
  - `page-last-updated` (placed page updated date)
  - `footer` (Matrix asset SquizLinks)
- [ ] Keep `BASE_DOMAIN` / `BASE_URL` documented in root `README.md` and `.example.env` as **local development only** (for `resolveLocalAmapiConfig` and `npm run cmp`).
