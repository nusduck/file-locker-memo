# Implementation — 2026-03-11 index refinement

## Goal
Respond directly to the latest visual feedback:
- stop showing note/snippet content in list cards
- make the rail read like a clean index, not a preview surface
- preserve the broader full-pass improvements unless they conflict

## Files changed
- `public/app.js`
- `public/styles.css`

## What changed

### 1) Removed content previews from list cards entirely
- Notes list cards no longer render `excerpt` text.
- Snippets list cards no longer render any code/text preview.
- The content itself still exists in the editor/preview pane; it is just no longer leaked into the list.

### 2) Reframed cards as index items
Both note and snippet cards now follow a simpler hierarchy:
- primary: title
- secondary: compact metadata row
- right-side chip: relative time for notes, language for snippets

Metadata is now limited to small factual cues:
- notes: line count + updated timestamp
- snippets: line count + updated timestamp
- snippets still show language in the headline badge

### 3) Cleaner visual hierarchy
- Added an explicit `item-card--index` treatment for tighter spacing.
- Improved hover/active treatment so selected cards feel more deliberate and less flat.
- Tightened title typography and metadata sizing.
- Switched metadata separators to a subtle inline bullet so the cards read more like product index rows.
- Kept the wider rail from the earlier pass, which now works better because cards are no longer visually noisy.

## Additional correction pass
After screenshot review, the list grammar was tightened one more step:
- titles are now explicitly left-anchored with no competing right-side badge in the headline
- notes and snippets both use the same bottom-right metadata cluster treatment
- notes use `Note` as a very weak lower-left label
- snippets use `Snippet` as the same weak lower-left label, while language/line/time sit together in the lower-right

This makes the title the obvious entry point and pushes supporting facts into a quieter bottom-right zone.

## Outcome
This refinement intentionally makes the list calmer and more product-like. The rail now behaves as an index for selection, while content remains in the detail pane where it belongs.
