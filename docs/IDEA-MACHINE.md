# PostForge — release idea workbench

A focused, responsive **Idea Machine** for an AI film and music studio. Enter a song or short-film topic and an optional audience, then use your own OpenRouter key to generate three YouTube title angles, a description and hashtags. Edit and copy individual fields or download the complete package as text.

## Run
```bash
npm ci
npm run dev
# Open http://localhost:5173/idea-machine/index.html
npm test
npm run test:e2e
npm run build
```
The built page is `dist/idea-machine/index.html`. It is a self-contained static workbench and can also be served from the `public/idea-machine/` directory using a local static file server. No application backend, account database, server secrets or paid infrastructure is required.

## Generate
1. Choose Song or Short film and enter your topic. Audience is optional.
2. Select **Connect your AI key**. Use a scoped, temporary key from your own OpenRouter account.
3. Generate, edit, copy or download. The request uses `openrouter/free` with zero prompt/completion price caps and no automatic fallback; free capacity and structured-output compatibility depend on the upstream service. The app never stores the key, does not make a request without a key or explicit Generate, and does not post anything to YouTube.
4. **Preview a non-AI example** works without a key (labelled sample, no inference). Requests use a 45-second timeout and support cancellation and clear error notices. Prior output and brief are retained if a model call fails.

Direct browser-only key use is a user-controlled demo workflow; use a limited or disposable key in a trusted browser. Your topic and audience are sent to OpenRouter when you generate; check its privacy and quota terms. Refreshing clears the in-memory key and draft. There is no owner-funded API or embedded credential.

## Implementation
This workbench uses semantic HTML, responsive CSS and lightweight JavaScript modules. It adapts the earlier PostForge's creator-idea concept and direct provider guardrails into a narrowly scoped song/film release workflow. The general social studio and earlier reviews are still present, but separate. Tests cover responsive layouts, sample mode, mocked AI requests, the free-only price and routing guard, validation, rate-limit errors, cancellation, text export and memory-only key storage. Mocked provider results verify the code path; they are not proof that a live account's quota or model is currently available.

## Possible next steps
Reusable release briefs, multilingual copy, saved local history, and a verified server-side key flow that does not transfer ownership or costs to the developer.

The broader PostForge social studio is documented in [its preceding review branch](https://github.com/Jxck007/PostForge/tree/review/postforge-editorial-relaunch).
