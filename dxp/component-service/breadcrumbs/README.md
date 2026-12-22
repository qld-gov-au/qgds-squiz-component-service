> Ported from the QGDS source repo. In this kernel repo use `npx vitest run dxp/component-service/breadcrumbs` and `npm run cmp`. Preview fixtures are `example*.data.json` at the component root.

# Breadcrumbs

Shows the trail from the site root to the page the component is placed on. Used below the banner or header wherever a trail is wanted.

## Folder layout

| Path | Contents |
| ---- | -------- |
| Root | `main.ts`, `manifest.json`, `preview.html`, `example.data.json`, `preview-trail.json`, `main.test.ts` |
| [`css/`](css/) | `breadcrumbs.scss` |
| [`js/`](js/) | `frontend.js` (collapse control for long trails) |

## DXP

- **Manifest name:** `breadcrumbs`
- **Namespace:** `qgds-bs5`
- **Version:** `0.1.0` — bump `manifest.json` `version` on deploy-worthy changes
- **Entry:** `main.ts`

## CMS fields

- **Wrapper classes** (`wrapperClasses`): optional extra classes on the `nav`

The trail is not editable in the CMS; it follows Matrix site lineage for the placement page.

## Data

`main` calls `resolveBreadcrumbs()` from [`dxp/utils/matrix/siteLineage/resolveBreadcrumbs.ts`](../../utils/matrix/siteLineage/resolveBreadcrumbs.ts). Preview trail items come from `preview-trail.json` (`previewItems`).

- **Live page with placement:** trail from Matrix site lineage; current page is the last item
- **Live page with placement but no Matrix env / failed fetch:** returns `""`
- **Live page with utilities and no placement** (not editor, not local dev): returns `""`
- **Editor, no utilities, or local dev (`IS_LOCAL`) with no placement:** mock trail from `preview-trail.json`
- **Homepage, 404-pattern titles, empty lineage:** returns `""`
- **Hidden (TYPE_2) links:** ancestors hidden via non-menu inbound links are omitted; folders are dropped when the link to the next crumb is hidden

Matrix env keys are listed in `manifest.json` `environment`. `API_HOME_PATHS` adds extra homepage paths (comma-separated). Tests stub `fetch` and use [`site-lineage-page-content.json`](../../utils/matrix/siteLineage/fixtures/site-lineage-page-content.json).

**Logging:** `resolveBreadcrumbs` warns on preview fallback and missing Matrix env; errors on failed requests. Shared lineage diagnostics (`siteLineageLog.ts`) are off by default. Set `SITE_LINEAGE_DEBUG=true` in `.env` during `npm run dev` to enable verbose lineage logs.

## Markup

QGDS Bootstrap 5 structure:

- `nav[aria-label="breadcrumb"] > ol.breadcrumb > li.breadcrumb-item`
- Ancestors are links; current page is `li.breadcrumb-item.active[aria-current="page"]` (text only)

Edge differences from legacy Handlebars:

- Empty output is `""` (not an empty `nav`), so client init does not attach to a blank list
- No `data-href` on the current item

## Styles and scripts

- **SCSS:** `css/breadcrumbs.scss` — included via [`src/styles/main.scss`](../../../src/styles/main.scss)
- **JS:** `js/frontend.js` — loaded with other components in [`src/scripts/main.js`](../../../src/scripts/main.js). Adds the collapse control for trails longer than five items (three when overflowing)

`preview.html` loads the public QGDS `qld.bootstrap.min.js` CDN bundle for raw cmp preview; kernel dev on port 4000 uses `frontend.js` instead (with guards against double init).

## Overlap with the banner

The banner `showBreadcrumbs` option renders its own trail via legacy lineage helpers. A page with both would show two trails until banner-side deduplication ships.

## Tests

- **Component:** `main.test.ts` — markup, placement/preview modes, escaping, editor, `IS_LOCAL`, failed fetch
- **Lineage:** `dxp/utils/matrix/siteLineage/resolveBreadcrumbs.spec.ts`, `siteLineageToBreadcrumbs.spec.ts`

Run:

```bash
npx vitest run dxp/component-service/breadcrumbs dxp/utils/matrix/siteLineage/resolveBreadcrumbs.spec.ts dxp/utils/matrix/siteLineage/siteLineageToBreadcrumbs.spec.ts
```

## Preview

- **`npm run cmp`** (or **`npm run dev`**): open the breadcrumbs entry in the component dev UI (~port 3000 / 5555). Mock trail from `preview-trail.json`; last item is the current page
- **Mock trail:** edit `preview-trail.json` (`title`, `url` per item). Use more than five items to exercise collapse at ≥992px width
- **Mock URLs:** `#` anchors avoid 404s on the dev server
- **Responsive:** below 992px, styles show only the parent as a back link; widen to see the full trail
- **Wrapper classes:** set `wrapperClasses` in `example.data.json`
- Restart cmp after changing `manifest.json`