# ViralCut AI — website starter

Responsive YouTube-to-Shorts web app. No end-user login, subscription, payment page, or membership feature.

## Features
- Public YouTube URL input, with optional start/end time.
- Server-side API proxy; provider API key is not exposed to browsers.
- Async job status polling.
- Displays generated clip titles, scores, thumbnails, and MP4 download links.
- Mobile and desktop responsive design.

## Processing and costs
This starter uses the LumiClip API. Its developer page currently advertises a one-time 60-minute free processing allowance, no credit card required, and 720p free exports. Further processing may require paid credits. The website itself has no subscription option, but unlimited free AI processing cannot be promised.

Create a free LumiClip account, open its Developer area, create an API key, and set it as `LUMICLIP_API_KEY` on the server. Never place the key in browser-side files.

## Run locally
Requires Node.js 20+.
1. Copy `.env.example` to `.env` and add your API key.
2. Run `npm start`.
3. Open `http://localhost:3000`.

## Deploy online
1. Upload this folder to a private GitHub repository.
2. Create a Node Web Service on Render (or another Node host).
3. Build command: `npm install`; start command: `npm start`.
4. Add `LUMICLIP_API_KEY` in the hosting dashboard's environment variables.
5. Deploy; the host will provide a public HTTPS URL.

## Rights and YouTube compliance
Only submit videos you own or have permission to reuse. Review YouTube's developer policies and the clipping provider's terms before public launch. YouTube API policies restrict downloading/caching audiovisual content without prior written approval. This app delegates processing to the selected provider; verify that its processing and rights model is appropriate for your use case.

## MVP limits
The current build uses the provider's returned clip results. A full timeline editor, custom caption themes, saved project library, and user-facing usage controls are not included yet. Add server-side rate limits before making the site public so strangers cannot consume your API credits.
