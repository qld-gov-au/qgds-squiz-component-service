> Ported from the QGDS source repo. In this kernel repo use `npx vitest run dxp/component-service/footer` and `npm run cmp`. Preview fixtures are `example*.data.json` at the component root.

# Footer (DXP)

Queensland Government site footer for QGDS Bootstrap 5. DXP Edge delivery uses TypeScript (`main.ts`). Markup follows QGDS Handlebars `footer.hbs` except where the QGDS spec differs (see [Markup parity](#markup-parity)). The four manifest previews (`default`, `defaultBlank`, `dark`, `darkAlt`) render through the DXP dev UI.

## Folder layout

| Path | Contents |
| ---- | -------- |
| Root | `main.ts`, `manifest.json`, `types.ts`, `preview.html`, `main.test.ts`, `example*.data.json` |
| [`lib/`](lib/) | `renderFooter.ts` (markup), `defaults.ts` (fallback content), `resolveFooterSquizLinks.ts` (Matrix asset links), `resolveFooterSquizLinks.test.ts` |
| [`css/`](css/) | `footer.scss` (light/dark/dark-alt palettes) |

## DXP

- **Manifest name:** `footer`
- **Display name:** Footer
- **Namespace:** `qgds-bs5`
- **Type / entry:** `edge` / `main.ts`
- **Version:** `0.1.0` — bump `manifest.json` `version` for each deploy.
- **Previews:** `default`, `defaultBlank`, `dark`, `darkAlt`. Each uses `preview.html` as the wrapper and an `example*.data.json` fixture.
- **Environment:** `BASE_DOMAIN`, `BASE_URL`, `MX_API`, `BEARER_AUTH`, `AMAPI_TOKEN`, `AMAPI_CACHE_TTL_WEEKS`. All optional (`required: false`). See [Content API and environment](#content-api-and-environment).

## Editor fields

The manifest has 25 editor fields in 9 top-level inputs. Four are inline-editable (`sitename`, `contact.content`, `contact.button`, `copyright.content`). `variant` is a quick option.

**Collapsed sections.** Object inputs **Contact us**, **Government links**, **Optional column 1**, **Optional column 2**, **Logo**, and **Copyright** set `ui:metadata.collapsedByDefault: true` (same pattern as the header). **Colour variant**, **Site name**, and **Acknowledgement of Country** stay expanded.

| Input | Fields | Notes |
| ----- | ------ | ----- |
| `variant` | 1 | Quick option. `default` adds no modifier class. |
| `sitename` | 1 | Shown above the columns. Empty hides the row. Inline editable. |
| `contact` | title, content, button, showList, list | Collapsed by default. `content` and `button` are inline editable. Empty values use the defaults. |
| `footerLinks` | list | Collapsed by default. Government links. Empty uses the spec defaults. Divider is fixed. |
| `optionalColumn1`, `optionalColumn2` | title, content, followLinks, customLinks | Collapsed by default. Column shows when it has content or links. Divider is fixed. |
| `acknowledgement` | 1 | FormattedText. Empty uses the default paragraph. Heading is always "Acknowledgement of Country". |
| `footerLogo` | show | Collapsed by default. Shows the Coat of Arms. |
| `copyright` | content, yearFrom | Collapsed by default. `content` is inline editable. `yearFrom` enables the start-year range (ForGov checkpoint 34). |

**Removed in the QGDS editor review:** organisation link (always shown), divider toggles, `footerLinks.title`, `copyright.showYearFrom`, custom logo image, separate top-level social/custom lists, `showFollowLinks` / `showCustomLinks`, repeatable acknowledgement list with editable heading.

All nested objects have `"required": []`.

## Markup parity

Compared with QGDS `footer.hbs`:

- **Same structure and classes:** `<footer class="qld-footer">` (plus `dark` or `dark-alt` where selected), `.container`, sitename row, contact column, government links, optional columns 1 and 2, legal `col crest` column, acknowledgement, Coat of Arms, copyright and organisation link.
- **Government links are a `nav`.** `<nav class="col-12 col-lg-2 border-column" aria-label="Footer navigation">` replaces a `div` with `aria-label`, which is not reliably announced.
- **Optional column links are a `nav`.** Column wrappers match `footer.hbs` classes. A `nav` labelled with the column title (or "Footer links") wraps only the social and custom link lists; heading and body sit outside. No `nav` when the column has no links.
- **Fixed dividers.** Government links and both optional columns use `border-column`. Contact does not. No editor toggles.
- **Default government links follow the QGDS spec.** `lib/defaults.ts` lists spec items 1–7 (Help omitted). Crown copyright is the copyright statement, not a nav link.
- **Fixed organisation link.** "Queensland Government" to `https://www.qld.gov.au` is always the last legal link.
- **Fixed acknowledgement heading.** Always "Acknowledgement of Country".
- **Copyright range.** Start year renders as `2003–2026` (en dash, no spaces).
- **Coat of Arms:** shared [`renderCoaLogo`](../../utils/logo/renderCoaLogo.ts) (same as header).
- **Editor mode:** `data-sq-field` when `info.ctx.editor` is truthy on `sitename`, `contact.content`, `contact.button`, `copyright.content`.
- **Escaping:** `xssSafeContent` for author HTML; [`attributes.ts`](../../utils/attributes.ts) for hrefs and `data-sq-field`; HTML via [`html.ts`](../../utils/html.ts) tagged template.

## Content API and environment

**Matrix asset links.** Any `SquizLink` with a `matrixAssetId` is resolved in `main.ts` before render. [`resolveFooterSquizLinks.ts`](lib/resolveFooterSquizLinks.ts) calls shared [`resolveOptionalSquizLink`](../../utils/squizLink.ts). Covers `contact.button`, `footerLinks.list[]`, and both optional columns (`followLinks[].link`, `customLinks[]`). The organisation link is fixed. Manual `url` values are not resolved; author `text` is kept.

After resolution:

- **Contact button.** With no URL, href uses `DEFAULT_CONTACT_BUTTON` (`qld.gov.au/contact-us`); label can come from the asset name.
- **Government and custom links.** Render only with a safe URL and label; otherwise dropped. Empty government list falls back to defaults.
- **Social links.** Render only with a safe URL.

**Local dev.** Without AMAPI tokens in the repo `.env`, the dev mock often returns a name but no URL: the contact button keeps the default href; link lists omit those entries. Set `BASE_DOMAIN` and `AMAPI_TOKEN` (or equivalent) to resolve real URLs locally.

Tests use a mocked resolver and make no network calls.

**Site lineage.** The footer does not use [`dxp/utils/matrix/siteLineage`](../../utils/matrix/siteLineage/). Footer links are authored only.

| Key | Why |
| --- | --- |
| `BASE_DOMAIN`, `BASE_URL` | Matrix origin for AMAPI / Content API |
| `MX_API`, `BEARER_AUTH` | Content API base and bearer token |
| `AMAPI_TOKEN` | AMAPI bearer for local dev |
| `AMAPI_CACHE_TTL_WEEKS` | Cache TTL for local AMAPI proxy |

Do not put secrets in the manifest.

## Runtime and CDN

Sites load QGDS Bootstrap 5 from the public CDN; the Edge function returns HTML only.

- **CSS:** Most footer classes match the CDN `qld.bootstrap.css` bundle. `css/footer.scss` supplies `dark` and `dark-alt` when bundled with the theme.
- **JS:** none for this component.
- **Preview styling:** `preview.html` loads published QGDS CSS/JS from the CDN (same pattern as the header).

## Accessibility check

Contrast was measured against WCAG AA (4.5:1 text, 3:1 UI). Contact button text on **default** and **dark** variants fails 4.5:1 (shared upstream button styles; do not override locally).

| Variant | Element | Result |
| ------- | ------- | ------ |
| default | Body text, headings, links | Pass |
| default | Contact button text | Fails 4.5:1 |
| dark | Body text, links, social icons | Pass |
| dark | Contact button text | Fails 4.5:1 |
| dark-alt | Checked elements | Pass |

## Tests

- **Files:** [`main.test.ts`](main.test.ts), [`lib/resolveFooterSquizLinks.test.ts`](lib/resolveFooterSquizLinks.test.ts)
- **Run:** `npx vitest run dxp/component-service/footer`
- **Covers:** variants, defaults, nav landmarks, link resolution, XSS/escaping, copyright year range, Coat of Arms, organisation link, editor `data-sq-field`, preview fixtures.

## Preview

- **DXP:** `npm run cmp` (or `npm run dev`), select `footer` and each preview. Restart after manifest or fixture edits.

## Known gaps

1. **Crown copyright** is the copyright line, not a government nav link.
2. **Class naming** uses `qld-footer`, `dark`, `dark-alt` (Bootstrap 5), not spec `qld__footer` BEM modifiers.
3. **`rel="noopener"`** on default contact phone/email HTML is stripped by `xssSafeContent`; `tel:` / `mailto:` hrefs remain.
4. **Empty sitename** hides the row, so inline edit needs a value entered in the form first.
5. **Empty lists fall back to defaults** for government links and contact details.
6. **Storybook / `footer.hbs` in the QGDS source repo** may lag this Edge implementation (Help link, old editor shape).