# Changelog

## 1.4.7

- Compute exact target ranges for AsciiDoc `link:`, inline `image:`, `xref:`, and shorthand `<<...>>` references even when target names match the macro prefix.
- Ignore escaped and hyphen-prefixed AsciiDoc macros across reference parsing, reference completion, and hover matching, and strip attributes after commas in `[#id,reftext]` anchors.
- Support paths containing spaces in AsciiDoc `include::` and `image::` reference completion and hover matching.
- Trigger workspace reference completion on `:`, and skip malformed external URIs safely when providing AsciiDoc document links.

## 1.4.6

- Improve AsciiDoc reference ranges for block image and include paths containing spaces.
- Ignore commented references and anchors, and match literal, listing, comment and passthrough block delimiters exactly.

## 1.4.5

- Isolate the fallback document theme from local AsciiDoc stylesheets instead of mixing both style systems in one cascade.
- Restore the standard Asciidoctor `#content` wrapper expected by existing stylesheets.
- Preserve stylesheet-defined table layout, including `width="100%"`, and quote block presentation.

## 1.4.4

- Remove the extension-defined block quote background so custom document styles and light document canvases cannot inherit a dark VS Code quote fill.

## 1.4.3

- Preserve document-defined block quote colors when a local AsciiDoc stylesheet is active.
- Keep the VS Code block quote palette as the fallback only when no document stylesheet is loaded.

## 1.4.2

- Stop preview-only scrolling from driving the source editor and causing scroll lock loops.
- Reveal the source editor only when a preview content block is clicked.
- Rename the internal preview-to-editor message to `revealSourceLine` to make the interaction intent explicit.

## 1.4.1

- Center the preview block that follows the source-editor caret or selection.
- Replace the current-source preview fill with a subtle outline to keep the document readable.
- Add `Ctrl+Alt+V` (`Cmd+Alt+V` on macOS) to open the current document preview.

## 1.4.0

- Add native AsciiDoc syntax highlighting, snippets, keyboard shortcuts, document symbols, breadcrumbs, and folding ranges.
- Add workspace-aware completion for xrefs, anchors, includes, and images, including `imagesdir` path handling.
- Add Go to Definition, document links, Find All References, and safe cross-file rename for explicit AsciiDoc anchors.
- Add Problems Panel Quick Fixes for misspelled local paths and anchors.
- Refresh diagnostics and open previews when referenced documents, stylesheets, images, or includes change.
- Highlight the current source block in the preview while keeping caret and scroll synchronization loop-safe.
- Keep the live workspace index bounded and exclude dependency, build, coverage, artifact, Git, and test-output directories.

## 1.3.1

- Rewrite the Marketplace README as a product-focused guide without development logs or hard-coded release details.
- Improve Marketplace categories, keywords, pricing, and gallery metadata.
- Restrict the VSIX to an explicit allowlist of runtime files, public documentation, licensing information, and the PNG icon.

## 1.3.0

- Synchronize the preview with the active source-editor line when the caret moves.
- Keep caret navigation, source scrolling, and preview scrolling on the same loop-safe synchronization flow.
- Restore the current caret position after opening or refreshing a preview.

## 1.2.0–1.2.9

- Add a floating formatting palette and source, split, and preview-only layouts.
- Add HTML, standalone HTML, embedded HTML, and Asciidoctor PDF export.
- Support Windows RubyGems installations of `asciidoctor-pdf`.
- Resolve relative PDF themes and font directories from the source document directory.
- Load local AsciiDoc stylesheets from safe document and workspace paths.
- Add secure nested AsciiDoc includes with line and tag selection.
- Improve title-bar actions, preview spacing, and export destination handling.

## 1.1.0

- Add source-editor formatting commands for AsciiDoc and Markdown.
- Add document layout commands and PDF export configuration.
- Add local AsciiDoc stylesheet support.

## 1.0.0

- Add live AsciiDoc and Markdown preview with synchronized scrolling and VS Code theme support.
- Add AsciiDoc completion, Hover help, and a Traditional Chinese syntax guide.
- Add image drag, paste, import, and automatic image syntax insertion.
- Add document Outline navigation, local link diagnostics, and Problems Panel integration.
- Add HTML export and workspace security boundaries.
