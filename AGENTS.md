# PostForge
Local-first social writing and visual card studio. Material 3 default, original warm orange/brown, responsive native-feeling UI.
- No publishing automation, LinkedIn scraping or unofficial account sign-in.
- No server inference, owner-funded credentials, Firebase, accounts or analytics.
- OpenRouter PKCE and temporary BYOK are direct, user-funded only; fixed verified provider origins and no redirects. No keys in localStorage, IndexedDB, logs, URLs, exported drafts or source. PKCE state/verifier only may be temporarily held in sessionStorage.
- Keep draft text in localStorage; saved raster images in IndexedDB, export text/PNG via browser downloads. No broad file permissions.
- Never send research without explicit user generation; public DEV article metadata and pasted notes only. No generic scraping/MCP in browser.
- Use truthful generated content, preserve sources, no fabricated claims, no fake engagement.
- Test npm run build, npm run lint, npm test and Playwright desktop + 320/390/430px. Verify CORS and published provider docs before adding another direct integration; mock paid calls, never consume owner credits.
