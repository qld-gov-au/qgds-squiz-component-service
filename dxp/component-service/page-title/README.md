# Page title

Outputs the name of the page the component is placed on, wrapped in an `<h1>`. Nothing else is output: no wrapper, no classes, no CMS fields.

Intended for content pages where the page name is the main heading, such as the Business Queensland grant guide pages (for example [How to prepare and write a grant application](https://www.business.qld.gov.au/running-business/support-services/financial/grants/prepare-write-application)).

## DXP

- **Manifest name:** `page-title`
- **Namespace:** `qgds-bs5`
- **Entry:** `main.ts` (`mainFunction: "main"`)
- **Version:** `0.1.2`. Bump `manifest.json` `version` on each deploy-worthy change.

## CMS fields

None. The input object has no properties. The name comes from the page the component is placed on: the Matrix site lineage asset whose id matches `ctx.assetId`. To change the output, rename the page in Matrix.

## Environment

Matrix env keys are listed in `manifest.json` `environment`. Lineage URL resolution uses the page origin from `ctx.url` (not `BASE_DOMAIN`).

| Key | Purpose |
| ----- | ----- |
| `API_IDENTIFIER` | Matrix API identifier |
| `BASE_PATH` | Site base path for URL resolution |
| `MX_API` | Matrix API base URL |
| `BEARER_AUTH` | Bearer token for Content API requests |
| `IS_LOCAL` | When truthy, local dev uses the preview fixture when there is no page asset |

## Behaviour

| Context                                      | Output                                                                                                                           |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Placed on a page                             | `<h1>` with the placed asset's name. Empty when the asset is not in the lineage, has a blank name, or the lineage request fails. |
| No placement, local dev, editor or Storybook | `<h1>` with the mock name from `preview-title.json`. No Matrix request.                                                          |
| No placement, live page                      | Empty.                                                                                                                           |

Placement is resolved from `ctx.assetId` only. A `pageUrl`-only placement renders nothing on a live page.

## Markup parity

New component with no `.hbs` counterpart. The output is `<h1>{name}</h1>` with no classes, so the QGDS heading styles apply.

The name is escaped as plain text, including quotes. `xssSafeContent` only filters tags, so it would still let an `<img>` through.

## Notes

- **One `<h1>` per page.** A banner with a title also outputs an `<h1>`. Do not place both on the same page without checking.
- **Not wired into any template.** Editors place it in the content area. No Handlebars page layout uses it yet.
- **Lineage request:** each live render makes one Matrix lineage request with `expandSectionChildren: false`.

## Styles and scripts

- SCSS: none.
- JS: none.

## Tests

- **File:** `main.test.ts`
- **Covers:** name output for the placed asset (matched by id), lineage base URL from `ctx.url`, escaping of markup and quotes, trimming, empty output (asset missing, blank name, failed request), editor output when placed, mock output in the editor, local dev and Storybook, and empty output on a live page without placement (no request made).

Run:

```bash
npx vitest run dxp/component-service/page-title
```

## Preview

- **Mock data:** `preview-title.json` (`name`).
- DXP default preview: `example.data.json` and `preview.html` in this folder.
- **`npm run cmp`:** open the page-title entry for interactive preview.