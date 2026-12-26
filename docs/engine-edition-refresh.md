# Engine whitepaper editions · 2026-12-26

The two canonical book pages now point to the updated personal technical whitepapers. Each has a site-native indexed chapter reader and a separately reviewed, original interactive reading edition. The main library's existing links stay stable; prior chapter deep links resolve to explicitly marked historical pages at their previous fixed source revisions, without duplicating catalog entries.

| Engine | Fixed upstream revision | Current native reading units | Original interactive edition |
| --- | --- | ---: | --- |
| vLLM | 8215411643d993d06e1fbcc9b0806f58b68cdfef | 168 (162 lessons plus 6 entry units) | 162 authored lesson players |
| SGLang | 8690b269f23fa9c1b4689d534b17920ce8894053 | 33 (31 chapters plus primer and Trace) | 153 authored movie containers |

## Public-scope adaptation
- Full offline repository code mirrors are excluded; the authored editions retain only public path/symbol metadata and links to exact GitHub source lines. Public tree membership and referenced line bounds were independently checked. Both fixed upstream Apache-2.0 LICENSE files are kept in the canonical book metadata; root NOTICE files were not present.
- vLLM: 11,069 public index entries matched the fixed tree; 1,884 exact path/line references across 784 source files checked.
- SGLang: 15,140 public paths and 167,982 symbol names verified, 1,337 GitHub references including 399 fixed source files, 488 automated film source excerpts matched. A local log example with no verified public provenance was converted to clearly marked synthetic teaching samples; the original formulas, interactions and general explanation were retained. The incomplete-UTF-8 teaching label uses the descriptive “U+FFFD / 未完” rather than the literal replacement glyph, to preserve the lesson while keeping the site's encoding gate strict.
- Original scripted reading editions live only at explicit /editions/{engine}/index.html paths. The separate static native chapter renderer continues to sanitize all source HTML. A restrictive CSP uses SHA-256 hashes for the reviewed executable inline scripts, disallows connections, forms, external scripts and embedded frames, and leaves public source links available. The metadata-only index stores no full source code. Local reader progress is browser-local.
- New interactive editions stay linked from every corresponding native chapter. Future manuscript updates require a new public-scope review, actual script inspection, updated hashes, authoritative source verification and browser regression. Do not exempt arbitrary manuscripts from the inert chapter sanitizer.

## Verification
The authored vLLM edition rendered all 162 lesson players in Chromium, and tested normal/cancellation paths, comparison, source search and line links, pause/resume and no-script fallback. SGLang browser tested 153 movie containers; 138 state machines, 380 scenario choices and 2,084 step actions were exercised, and low-risk synthetic examples, Trace, public source search and no-script fallback checked. These are teaching and UI checks, not GPU inference benchmarks or production validations. No claim is made that every source interpretation was independently re-proven.
