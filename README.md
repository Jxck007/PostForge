# PostForge

## Release idea workbench (review branch)

The focused [Idea Machine](public/idea-machine/index.html) turns a song or short-film topic into three YouTube title angles, an editable description and hashtags using your own OpenRouter key. It also has a clearly labelled non-AI preview, copy and text download. Run `npm ci && npm run dev`, then open `http://localhost:5173/idea-machine/index.html`. The [complete workbench README](docs/IDEA-MACHINE.md) explains provider limits, tests, and local setup. This is separate from the social-post studio below.

A local-first social post studio. Write, design, review, and manually share a caption with a card on LinkedIn, X, Instagram, Facebook or Threads. Material 3 is the default; copper light/dark themes and optional Astryx-inspired style.

## Run locally

```bash
npm ci
npm run dev
npm run build
npm run lint
npm test
```

No environment file, Firebase, account or backend needed. Deploy the generated `dist/` as a static site with SPA deep-link fallback, HTTPS and restrictive security headers (Cloudflare Pages example in public/). Never deploy the old server inference endpoints. They return 410 and are retained only for regression tests. Serve OAuth callback without logging its query.

## AI connections

- OpenRouter: official PKCE sign-in or a temporary own key, free text router with JSON format, zero-price cap and no fallback; explicit image model selection and paid-image consent. Text generation has a 45-second deadline and Cancel. A prominent alert distinguishes rejected/expired keys, rate limits, billing/permission failures, unavailable models and malformed output. A countdown appears only when actual response reset headers are available. No automatic retry.
- Gemini, Groq, Cerebras, xAI Grok: direct text BYOK to their official HTTPS endpoints. Enter a current exact model ID (Groq suggested model editable). Keys in React memory only. Request uses user's quota/credits, not this project's. No automatic paid fallback.
- OPTIONS preflight for the four additional origins passed without credentials; real authenticated inference is not tested. Providers generally advise keeping keys server-side: this is an explicit user-controlled browser-only option; use scoped, short-lived/disposable keys, trusted browsers and review provider billing/privacy limits. No secret is placed in source, URL, storage, server, logs or exports. Browser password managers may offer save/autofill separately. Reload/disconnect clears local key; revoke at provider if needed.
- Hosted consumer ChatGPT plan sign-in needs approval for hosted applications; official local open-source sign-in is a separate future edition. Claude browser sign-in is not an API. Manual copy/paste works today. LinkedIn draft creation is not supported by its published Posts API; manual post only.

## What stays local

Saved draft text/platform/template in localStorage, raster images in IndexedDB. Download TXT and exact 1200×630 PNG before clearing site data or switching devices. Review character counts in the destination (counts here are approximate; platform/account-specific limits and image sizes vary). No auto posting. Offline, unbranded templates work without any key. Open Visual and select Generate image from post to edit the prompt, load the image model catalogue and choose a compatible model. Only the OpenRouter image endpoint is integrated; other connected text providers are not assumed to support images. A free template remains available if no free image model exists. Copy & open uses the real destination URL directly and keeps a separate manual link in case popups or clipboard access are blocked. Video ideas are not exposed in this MVP.

## Research

Discover refreshes public DEV articles; the source name/date remain visible. Paste source links, facts or recent research in the editor. No Agent Reach runtime, arbitrary crawling or automated news claims. OpenRouter provider-led search may be added with verified citations and explicit cost consent in a later version. Never present unverified notes as current facts.

Provider references: [OpenRouter PKCE](https://openrouter.ai/docs/guides/overview/auth/oauth), [Gemini API](https://ai.google.dev/api/generate-content), [Groq](https://console.groq.com/docs/text-chat), [Cerebras](https://inference-docs.cerebras.ai/), [xAI](https://docs.x.ai/), [Sign in with ChatGPT](https://developers.openai.com/siwc/quickstart).
