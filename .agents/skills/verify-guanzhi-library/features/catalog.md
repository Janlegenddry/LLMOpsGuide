# Book catalog
## Sub-features
Single grouped book list, unique record cards, search and topic filters, group count, empty state, jump and clear.
## How to get to it (user POV)
Home → Whitepapers and technical studies; sidebar → 白皮书与专题; component link #deepseek-components; model link #model-studies.
## Driving it with Playwright
Use #library-query, #library-topic, #library-reset, visible data-library-record, #library-count, and group links. The known DeepSelect book should be reachable; search nonsense shows empty, clear restores catalog; group jump clears filters by design.
## Gotchas
Never click raw upstream links in the harness. Keep deep anchors #all-whitepapers, #inference-engines, #deepseek-components, #model-studies and book slugs.
