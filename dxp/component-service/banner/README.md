# Banner

QGDS Bootstrap 5 banner for the top of a page: title, optional breadcrumbs, optional subtitle and abstract, optional call to action (buttons or cards), and an optional hero image.

## Folder layout

| Path | Contents |
| ---- | -------- |
| Root | `main.js`, `manifest.json`, `preview.html`, `example.data.json`, `main.test.js` |
| [`css/`](css/) | `banner.scss` |

## DXP

- **Manifest name:** `banner`
- **Namespace:** `qgds-bs5`
- **Version:** `0.1.1`. Bump `manifest.json` `version` on each deploy-worthy change.
- **Entry:** `main.js`. The component stays on JavaScript for now.

## CMS fields

| Field | Notes |
| ----- | ----- |
| `textContent.title` | Required for live output. Inline editable. Filtered with `xssSafeContent`. **Text content** stays expanded in the editor (title is required). |
| `textContent.subtitle`, `textContent.abstract` | Inline editable. Left out of live output when empty. |
| `textContent.blockTitle` | Adds `as-block` to the title. |
| `generalSettings.wrapperClasses`, `bannerType`, `variantClass` | Classes on the outer `div`, escaped. **General settings** is collapsed by default. |
| `generalSettings.showBreadcrumbs` | Shows the trail from the site root to the page the banner is placed on, from the Matrix site lineage (see below). |
| `backgroundType` | The hero image only renders for `with-hero-image`. |
| `bannerImageField.squizImageField` | SquizImage only. Inline editable. **Image** section is collapsed by default. The URL must be `http(s)`, `mailto`, `tel` or relative. The alt text is escaped. |
| `imageClasses` | Classes on the image wrapper, escaped. |
| `callToAction` | `none`, `buttons`, `cards` or `cards-mixed`. |
| `ctaItems[].link` | SquizLink. Matrix asset picker links are resolved with `resolveSquizLink` before render. |
| `ctaItems[].variantClass` | `btn-primary` or `btn-secondary`. Used for buttons only. |

**Removed: custom image URL.** The `imageSource` selector and its `customUrl` option are gone. The image is SquizImage only. The `bannerImageField.squizImageField` data path is unchanged, so existing SquizImage content still renders. Content saved with `customUrl` renders with no image; migrate those banners to a SquizImage before deploying.

**Empty output.** Live output is `""` when `textContent.title` is empty. In edit mode the markup is kept so the editor can type into it.

**CTA items.** In live mode, an item is dropped when its link has no safe URL, so the banner never renders `href="#"` or a `javascript:` link. In edit mode, items without a URL are kept with a placeholder `href="#"` so the editor can fix them. Each item keeps its manifest index, so the `data-sq-field` paths and the mixed card colours stay correct when another item is dropped.

## Environment

Matrix env keys are listed in `manifest.json` `environment`:

| Key | Purpose |
| ----- | ----- |
| `API_IDENTIFIER` | Matrix API identifier |
| `BASE_PATH` | Site base path for URL resolution |
| `MX_API` | Matrix API base URL |
| `BEARER_AUTH` | Bearer token for Content API requests |
| `API_HOME_PATHS` | Extra homepage paths (comma-separated) |
| `IS_LOCAL` | When truthy, local dev uses the preview breadcrumb trail when there is no placement |

This component does not declare `BASE_DOMAIN`, `BASE_URL`, or AMAPI-related keys (`AMAPI_TOKEN`, `AMAPI_CACHE_TTL_WEEKS`, `AMAPI_DISK_CACHE`).

## Breadcrumbs

The trail comes from the Matrix site lineage through `resolveBreadcrumbs` in [`dxp/utils/matrix/siteLineage/resolveBreadcrumbs.ts`](../../utils/matrix/siteLineage/resolveBreadcrumbs.ts). This is the same data source as the standalone breadcrumbs component, so the two show the same trail. The current page is the last item and is shown as text.

- **Live page with placement** (`hasPlacementContext`): the trail comes from site lineage. No trail means no `.banner-breadcrumbs` wrapper.
- **Live page with no placement:** no trail and no lookup.
- **Editor, local dev (`IS_LOCAL`) or no utilities:** the preview trail from `siteLineage/fixtures/preview-breadcrumbs.json`. The default `example.data.json` turns breadcrumbs on, so the DXP preview shows them.
- **Hidden (TYPE_2) links:** an ancestor is dropped when the link into it is hidden. A folder is also dropped when its link to the next trail item is hidden, so page → folder → page shows only the two pages. Pages are never dropped by the outgoing-link rule, and the current page is always shown.
- **Escaping:** titles are escaped as text. URLs must pass `safeUrl`. A breadcrumb with an unsafe URL renders as plain text.
- **Logging:** shared lineage diagnostics are off by default. Set `SITE_LINEAGE_DEBUG=true` in `.env` during `npm run dev` for verbose logs. Warnings and errors are still logged.

When both the banner and a standalone breadcrumbs component are on the same page, the trail can appear twice until page layouts deduplicate it.

## Edit mode

`data-sq-field` attributes are written only when `componentUtilities.ctx.editor` is true. Live output has none. In edit mode the subtitle, abstract, CTA text and URL, and image targets are rendered even when empty.

## Markup and security

- Edge returns `""` when the title is empty on live pages.
- Edge escapes every attribute value. Text goes through `xssSafeContent`.
- Edge drops CTA items with no safe URL in live mode.
- The decorative card arrow icon is `aria-hidden="true"`.
- The image wrapper has `role="img"` and `aria-label` only when there is alt text; otherwise it is `aria-hidden="true"`.

Class names follow QGDS Bootstrap 5: `qld-banner`, `banner-inner`, `banner-content`, and related structure.

## Styles

- SCSS: [`css/banner.scss`](css/banner.scss)

Long breadcrumb trails in the banner use the same collapse behaviour as the standalone breadcrumbs component when the site loads the QGDS breadcrumb init script.

## Tests

- **File:** `main.test.js`
- **Covers:** preview data render, empty output in live and edit modes, edit-mode targets, CTA href and aria-label escaping, unsafe CTA URLs, items with no URL, Matrix asset picker resolution (stubbed `info.fns`), mixed card colours after a dropped item, breadcrumbs from site lineage (stubbed `fetch`) with title escaping, script-URL handling, empty and failed lineage, the live placement gate, editor and local dev preview trail, wrapper class escaping, and hero image URL, alt text and edit placeholder.

Run:

```bash
npx vitest run dxp/component-service/banner
```

No test calls a live Matrix service. Lineage and asset lookups are stubbed.

## Preview

- DXP default preview: `example.data.json` and `preview.html` in this folder
- Component dev UI: `npm run cmp` (or `npm run dev`)

## Known gaps

1. **Escape helpers are local.** `escapeAttribute`, `safeUrl`, `safeTarget` and `cssUrl` live in `main.js`. Consider moving them to a shared helper when a shared module exists.

## Related docs

- [docs/CODING_STANDARDS.md](../../../../docs/CODING_STANDARDS.md)
- [docs/MIGRATION_HBS_TO_DXP.md](../../../../docs/MIGRATION_HBS_TO_DXP.md)
- Design reference: [Queensland Health QGDS](https://www.design-system.health.qld.gov.au/)