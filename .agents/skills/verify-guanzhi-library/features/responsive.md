# Responsive navigation and preferences
## Sub-features
Mobile menu, current navigation, theme preference, reduced motion, no-script reading.
## How to get to it (user POV)
Use desktop or mobile viewport; sidebar theme switch; mobile menu button; open a book.
## Driving it with Playwright
Exercise #nav-open, choose real sidebar link, check aria-expanded false after navigation and zero horizontal overflow. Toggle theme and reload, then restore light. Use reduced-motion and disabled JavaScript contexts; verify original content and static explanation still readable.
## Gotchas
Use an isolated browser context. Do not change the user's real browser/theme. No-script does not promise interactive search.
