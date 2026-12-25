# Home and discovery
## Sub-features
Primary search, latest SOTA events, recent full reports, shelf shortcuts and practice entries.
## How to get to it (user POV)
Home, or click library brand. Choose a recent event/report, or type a keyword and submit.
## Driving it with Playwright
Click the actual event link (record ID from sota.json), confirm the anchor. Enter DeepSelect in #home-query, submit and wait for #library-query to restore. Verify matching actual result and keyboard-search dialog.
## Gotchas
Published and checked dates are distinct; latest data means the published snapshot, not a live service health indicator. A blank input before hydration is not the restored filter.
