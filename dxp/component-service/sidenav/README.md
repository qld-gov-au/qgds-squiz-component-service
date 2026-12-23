# Side navigation

QGDS Bootstrap 5 side navigation for the section that holds the current page. It shows the direct parent page as the title, that parent's child pages as the list, and the current page's child pages under it.

## DXP

- **Manifest name:** `sidenav`
- **Namespace:** `qgds-bs5`
- **Version:** `0.1.3`. Bump `manifest.json` `version` on each deploy-worthy change.
- **Entry:** `main.js`

## CMS fields

| Field | Notes |
| ----- | ----- |
| `collapseTitle` | Required. The label on the mobile collapse button. Inline editable. |
| `showChildren` | Default `true`. Shows the current page's child pages under it. |
| `wrapperClasses` | Classes on the `nav`, escaped. |

## Environment

Matrix env keys are listed in `manifest.json` `environment`:

| Key | Purpose |
| ----- | ----- |
| `API_IDENTIFIER` | Matrix API identifier |
| `BASE_PATH` | Site base path for URL resolution |
| `MX_API` | Matrix API base URL |
| `BEARER_AUTH` | Bearer token for Content API requests |
| `IS_LOCAL` | When truthy, local dev uses the preview navigation fixture when there is no page asset |

This component does not declare `BASE_DOMAIN`, `BASE_URL`, or AMAPI-related keys (`AMAPI_TOKEN`, `AMAPI_CACHE_TTL_WEEKS`, `AMAPI_DISK_CACHE`).

## Navigation source

Lineage comes from the shared `siteLineage` helpers that the header uses: `fetchSiteLineage` for the lineage (including URL enrichment for derived paths), and `siteLineageToSectionNav` for the section tree. The component set needs `MX_API` and `BEARER_AUTH` to load the whole section. Without them the section is not expanded, so siblings and child pages can be missing.

**Navigable types:** menu-linked children with a resolvable name and URL are listed, including `page`, `page_standard`, `page_content`, `page_redirect`, `folder` and `site` (via `siteLineageToSectionNav`).

Hidden (TYPE_2) links:

- A child whose link into the tree is hidden is not listed, and its children are not searched. The rule below is the exception.
- A folder whose child links are all hidden is not listed. Its pages move up into its place, so page one → folder → page two shows page two under page one. Pages are not dropped by this rule.
- A folder with at least one menu-linked child is listed, with only its menu-linked children. Hidden children stay out.

Untyped links:

- The sidenav opts in to `untypedLinksVisible: true`, so a child whose link has no type is shown. Header nav and breadcrumbs keep the shared menu policy and hide untyped links. This is intentional: the sidenav and the header differ here on purpose.

**Structure**

- **Title:** the direct parent page, linked.
- **List:** the parent's child pages. The current page is marked `aria-current="page"`.
- **Expanded:** the current page's child pages, when `showChildren` is on.
- **Top-level page:** a page directly under the site has no parent in its section. It is the title, and its child pages are the list.

**Empty output.** Live output is `""` when the current page is not in the section, or when the lineage request fails. Edit mode keeps the markup so the editor can still set `collapseTitle`.

**No page asset.** Storybook, the Matrix editor preview, and local dev (`IS_LOCAL`) use the fixture in [`preview-navigation.json`](preview-navigation.json). Live output with no page asset and without editor or local dev is empty.

## Edit mode

`data-sq-field="collapseTitle"` is written only when `componentUtilities.ctx.editor` is true.

## Markup

Edge component structure uses `qld-side-navigation`, `nav-wrapper`, `nav-title`, `nav-item` and `nav-link` class names. Edge renders two levels (the current page's children, not their children). The current page is marked with `aria-current="page"`. Edge returns `""` when there is nothing to navigate. Edge escapes `wrapperClasses`, link URLs and page names.

## Styles

- SCSS: [`css/sidenav.scss`](css/sidenav.scss)

The mobile collapse uses Bootstrap collapse behaviour from the site bundle.

## Tests

- **File:** `main.test.js`
- **Covers:** parent title, sibling list and active page, top-level page case, `showChildren`, lineage arguments, empty output in live and edit modes, edit-mode `data-sq-field`, preview fixture, local dev (`IS_LOCAL`), and escaping of `wrapperClasses`, link URLs and page names.

Run:

```bash
npx vitest run dxp/component-service/sidenav
```

No test calls a live Matrix service. `fetchSiteLineage` is mocked. The tree builder runs for real.

## Preview

- DXP default preview: `example.data.json` and `preview.html` in this folder
- **`npm run cmp`** (or component dev UI): open the sidenav entry for interactive preview

## Known gaps

1. **Two levels only.** The tree builder already produces every level. Adding a third level is a small change, but it changes what editors see on deployed pages, so it needs a decision.
2. **Escape helpers are local.** `escapeAttribute` and `editorSqField` are copied from the banner. Move them to a shared helper with the other copies once the Card branch is merged.