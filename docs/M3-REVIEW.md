# Mobile-first studio review — 30 Dec 2026
Source branch: review/postforge-editorial-relaunch, b4107eece7a899cabe0b9b0c4f70d4bc22edc834. The previous temporary workspace was erased after cloud suspension; this is a reconstruction, not a verbatim restore. No cloud auth/publishing changes.

Design references:
- https://m3.material.io/components/navigation-bar/guidelines — compact four-destination nav, single selected tonal indicator, settings in appbar.
- https://m3.material.io/styles/color/system/overview — surface, container, high container, primary/on-primary, primary container/on-container, outline, on-surface pairings with light/dark themes.
- https://m3.material.io/foundations/layout/canonical-examples/overview — mobile focused editor and desktop adaptive split panels.
- https://buffer.com/changelog/post-composer-improvements — writing first, channel handoff later.

The studio uses a single new post action, a real recent draft list, an editorial studio cover, two secondary entry points, topic results directly, focused writing, visual template editing, then review. Appearance stores only 'light', 'dark' or 'system' in local storage; it does not store any key. Direct OpenRouter uses the free router only with key in React memory; app starter functions offline. Pollinations is optional and may fail; upload is available. DEV public topic fetch validates source URLs; no protected pages are bypassed. User still manually posts in LinkedIn.

No remote writes/deployment. Physical-device keyboard and assistive technology remain unverified.

Verification: production build/lint and 3 retained Node tests passed. Chromium local workflows passed at 320,390,430 and 1366px, appearance persisted across reload, system appearance responds to OS theme emulation, nav selection and overflow verified, real PNG downloaded, local save worked, and mocked direct BYOK used only OpenRouter free routing without persistence. Main role contrast ranges 7.07–14.64:1 in light and 7.19–15.17:1 in dark. Live providers and actual manual LinkedIn handoff were not exercised. The standalone browser was recovered after its initial official download failed; no browser agent or third-party account was used.
