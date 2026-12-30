# PostForge relaunch

The existing warm editorial identity remains. Instead of a generic analytics dashboard, the workbench leads with a writing prompt and a sample editorial composition, then offers three clearly different entry points: RSS discovery, your own idea, and a project update. A dedicated Idea Machine supports YouTube without changing the original LinkedIn workflow.

The product is human-reviewed and manually published. Browser-local drafting works without signing in, and the YouTube starter is explicitly labeled as a template, not AI. Gemini requests are server-side only and cloud sync is optional. Do not publicly enable metered AI without access controls and quota limits.

Changes are checked against desktop (1366×768) and mobile (390×844), keyboard focus, reduced motion, route navigation, source selection, editing, draft storage and exports. Vercel remains the original full-stack deployment target. A static demonstration must identify unavailable server generation honestly.

## Verification performed

- Baseline and revised lint/build succeeded; three unit/API validation tests passed.
- Browser tests passed individually at both widths using local Chromium, including custom project source, starter, draft persistence, active navigation, and no horizontal overflow across all routes.
- The AI response flow used a mocked response for UI verification; the endpoint's missing-key response was observed in a unit test. A real Gemini call was not tested.
- Real 1200 × 630 PNG export worked at both widths. Screenshots use example data only.
