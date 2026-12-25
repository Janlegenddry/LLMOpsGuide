---
name: verify-guanzhi-library
description: Verify the actual Guanzhi Library browser surface after changes to navigation, catalog, content, reading pages, animation, radar, model monitoring, jobs or events. Exercise user entry points, capture screenshots and validate state instead of claiming success from a build alone.
---

# Verify Guanzhi Library

This project-local workflow follows Lauren Tan's pstack create-verification-skill, experience-first, and prove-it-works principles. Reference: https://github.com/cursor/plugins/tree/3f7f415a493a0d5d42c8a178469f0146e8e7f6a1/pstack. No upstream scripts or external services are executed.

## Launch and doctor
- In the checkout, use Node 24 and locked dependencies. Run npm test, npm run build, npm run library:verify, npm run content:verify. The build produces the actual Astro artifact in dist, including standalone handbooks. The JSON and link checks do not prove UI behavior.
- The browser harness accepts an installed Playwright module. Set PLAYWRIGHT_MODULE to a locally available module if Playwright is not installed in the project; optionally set CHROMIUM_PATH to the browser executable. Do not install packages unless needed and authorized.
- Run: node scripts/verify-ui.mjs --output /tmp/guanzhi-ui-proof. Use --all for a book/chapter and radar regression sweep. The harness checks that real build output exists, serves only the built artifact at the fixed base path, uses isolated headless browser contexts and blocks external network requests. No signed-in user browser or production mutation is needed.
- If Chromium fails to launch, switch to a suitable browser execution environment and repeat; do not mark screenshots or behavior verified from a successful compile.

## Drive
See features/README.md. Drive visible controls, headings, links and semantic roles, not private helper state. Verify success, empty state, reset, URL reload, navigation return, reduced-motion/no-script behavior as relevant. All existing public URLs must remain reachable even when labels change.

## Evidence
The command writes screenshots, observed cases/results, and page-level regression facts in the specified output directory. Derive expected results from the contract independently. Passing cases are not a handbook quality score. When shipping, check serial remote main, CI/Pages success and real HTTP GET samples; compare the complete public content asset tree for a wide layout change.

## Cleanup
The harness closes only contexts and browser it launched in finally blocks. It runs no background server and does not clear browser data outside its isolated profiles. Evidence survives cleanup. Never delete the user's original working checkout or local browser data.
