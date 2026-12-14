# EPlayerX API Service

**English** | [简体中文](./README.md)

A media content API service built with [Hono](https://hono.dev/) framework, providing TMDB API proxy and Douban trending content scraping.

## ☁️ One-Click Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fliixing%2Feplayerx-homepage&env=TMDB_API_TOKEN&envDescription=TMDB%20API%20Token%20is%20required.%20Get%20it%20from%20https%3A%2F%2Fwww.themoviedb.org%2Fsettings%2Fapi&project-name=eplayerx-api&repository-name=eplayerx-api)

> ⚠️ **Important**: During deployment, Vercel will prompt you to enter the `TMDB_API_TOKEN` environment variable. This is required. Please obtain your Token first by following the instructions below.

## tvOS managed subtitle translation (DeepSeek / OpenAI)

`POST https://api.eplayerx.com/subtitles/deepseek/v1/chat/completions` accepts EPlayerX / KSPlayer single-line and batch subtitle requests.
tvOS defaults to the built-in service without client credentials. Selecting **DeepSeek** or **OpenAI** instead uses the user's own key with that provider's official API. Existing custom configurations are preserved; the translation toggle remains user-controlled. The built-in service sends subtitles to the provider selected by the server.

Configure the server secret and deploy to Cloudflare Workers:

```bash
npx wrangler secret put DEEPSEEK_API_KEY
npx wrangler secret put OPENAI_API_KEY
npm run deploy:cf
```

The existing endpoint, client `model: "deepseek-flash"`, single/batch payloads and responses stay unchanged. Set the Worker variable `SUBTITLE_TRANSLATION_PROVIDER` to `deepseek` (default when absent) or `openai` in Cloudflare's Variables and Secrets and deploy that variable to switch providers. `npm run deploy:cf` uses `--keep-vars` to preserve this remote setting; keep it out of `[vars]` in `wrangler.toml`.

The selected provider's secret and the `SUBTITLE_RATE_LIMITER` binding in `wrangler.toml` are required; unknown providers or missing configuration return 503 without a paid request or fallback. Both providers share the same 60 requests/minute/IP quota. Other limits: 64 KiB request body, 30 subtitles, 4096 output tokens, 18-second upstream timeout, no automatic retries. Cloudflare limits are approximate per location and shared by users behind the same IP; they are not a global spending cap.

The server uses `deepseek-flash` for DeepSeek or [`gpt-6-luna`](https://developers.openai.com/api/docs/models/gpt-6-luna) for OpenAI (`reasoning_effort: "none"` for lower latency, `store: false`). Both disable thinking and streaming and rebuild the translation prompt. Caller instructions/tools are not forwarded. Upstream error details are hidden; application code does not log or cache subtitles or keys. The plain Bun/Docker server does not enable this endpoint because it requires Workers bindings.

New clients may include a `names` glossary in batch input (up to 32 pairs, each source/translation up to 80 UTF-16 code units). The same response returns translations and explicit person names from that batch, without an extra API request. Clients retain up to 64 pairs in memory for the current subtitle track; seeks preserve them, while movie, track, language or service changes clear them. The server does not persist this memory. Older clients retain their array response format.

Validate with `node --import tsx --test src/subtitles/deepseek.test.ts` and `npm run test:ts`.

## Library AI recognition fallback

`POST /media/recognize` and `POST /media/recognize/android` handle unmatched items and ambiguous matches after ordinary scraping. Both default to `deepseek-flash` with `DEEPSEEK_API_KEY`, thinking disabled and server-validated JSON. To switch back to `gpt-6-luna` with `OPENAI_API_KEY`, set the remote Worker variable `MEDIA_RECOGNITION_PROVIDER` to `openai` and deploy. Set it to `deepseek` or remove it to restore the default. An invalid provider or missing key returns 503. Failures never trigger a second provider. Subtitle translation has its own setting.

The Android route requires no purchase and shares the same IP quota. Only users with platform Pro or all-access Pro can use `/media/recognize`. Clients read the real RevenueCat entitlement snapshot and automatically send `Authorization: Bearer <App User ID>`. The server independently checks active entitlements (including lifetime and grace periods) with its configured `REVENUECAT_API_KEY`, caching for at most 60 seconds and never past expiry. Missing identity returns 401, missing Pro returns 403, and verification failures never call AI. Debug feature unlocks do not bypass this gate. The user ID acts as a bearer credential for this endpoint and is never logged by application code. Configure the existing project public RevenueCat SDK key as the Worker `REVENUECAT_API_KEY` secret; caller-provided API keys are not accepted.

Send `filename`, up to three nearby `folders` labels, parsed `title`, optional `year`, `type` (`movie` / `tv`), `language`, and `reason` (`unmatched` / `confirmation`). No source URLs, media contents or cloud credentials are sent. The model considers abbreviations, aliases, folders, region, year, synopsis and candidate popularity to choose the most likely work, preferring the mainstream version when same-title works lack version clues. Accepted IDs and saved metadata come from TMDB. Uninformative input returns `{"match":null}`; failures preserve the previous state.

Only library scans enable the fallback. Matched items, explicit IDs, complete NFOs, manual bindings and playback do not call AI. Clients coalesce requests per work, cache attempts for five minutes and allow two concurrent AI requests; parsed episode numbers stay intact. Workers require `MEDIA_RECOGNITION_RATE_LIMITER` (30 requests/minute/IP, approximate per location, not a global spending cap). Requests are limited to 8 KiB with a 25-second overall deadline. Model requests are never retried. Pre-model 429 / 503 failures use the client scan queue's bounded retries and Retry-After; 401 / 403 stops further AI requests in that scan. Unique regional/year matches and strongly supported movie catalog entries can resolve without a model. Optional detail failures preserve the verified search identity and its actual metadata language.

Abbreviations and generic filenames such as `movie` / `video` prefer descriptive work folders; explicit regional clues outrank popularity. Only the AI fallback allows a one-year premiere/wide-release difference. Pre-switch results for 56 synthetic samples are retained in the [evaluation report](./artifacts/media-recognition-multi-2026-11-14.json).

Validate with `node --import tsx --test src/media-recognition.test.ts src/media-pro-access.test.ts`.

## 🔑 Get TMDB API Token

1. Visit [TMDB](https://www.themoviedb.org/) and create an account
2. Go to [API Settings](https://www.themoviedb.org/settings/api)
3. Apply for an API Key (Developer type is sufficient)
4. Get the **API Read Access Token** (long string starting with `eyJ`)
5. Enter this Token when deploying on Vercel

## ✨ Features

- 🎬 **TMDB API Proxy** - Movie & TV show search, details, images, credits, etc.
- 🔥 **Douban Trending** - Scrape trending movies, TV series, anime, variety shows from Douban
- 📡 **Discover** - Discover TV content by language and network
- 🖼️ **Image Proxy** - TMDB image proxy with caching support
- ☁️ **Cloud Storage** - Store scraped data using Cloudflare R2

## ⚙️ Environment Variables

Remote `/crawler/crawl/*` and `/crawler/cron/*` endpoints require `Authorization: Bearer <BLOCKS_ADMIN_PASSWORD>`.
GitHub Actions run local scripts directly; Worker scheduled calls supply this credential.
Uncached `/ratings` lookups on Workers require `RATINGS_RATE_LIMITER` (60/minute/IP); missing bindings fail closed.
Rating cache keys use only the effective media type and ID. Per-location limits are not a global spending cap.

| Variable | Required | Description |
|----------|----------|-------------|
| `TMDB_API_TOKEN` | ✅ | TMDB API Read Access Token |
| `TVDB_API_KEY` | ❌ | TheTVDB v4 project key for `/tvdb` seasons and episodes |
| `MDBLIST_API_KEY` | ❌ | MDBList API key(s) for `GET /ratings` (comma-separated, round-robin) |
| `R2_ACCESS_KEY_ID` | ❌ | Cloudflare R2 Access Key |
| `R2_SECRET_ACCESS_KEY` | ❌ | Cloudflare R2 Secret Key |
| `R2_BUCKET_NAME` | ❌ | R2 Bucket Name |
| `R2_ACCOUNT_ID` | ❌ | Cloudflare Account ID |
| `R2_CUSTOM_DOMAIN` | ❌ | R2 Custom Domain |

## 📄 License

MIT License


Cloudflare Cron refreshes ratings for the first 20 trending movies and TV shows daily at 06:17 UTC (requires `MDBLIST_API_KEY` and R2 credentials), using about 40 MDBList lookups per day. Existing scores are refreshed, failures preserve previous values, and servers reload the ratings cache hourly. Static community lists still use the manual backfill script.

### Independent language preferences

Home configuration and media-list endpoints accept optional `metadataLanguage`, `posterLanguage`, and `logoLanguage` parameters. Existing `language` behavior is preserved: it selects home headings and supplies the legacy defaults when independent preferences are absent. Metadata uses TMDB language tags such as `zh-CN`; posters and logos also accept `original`.

Default posters and logos follow the App's `language`, independently of `metadataLanguage`. Empty preferences restore these defaults; `original` selects the work's original language. Missing preferred artwork falls back to the original language, then textless artwork.

For example, `language=en-US&metadataLanguage=zh-CN&posterLanguage=zh-TW&logoLanguage=ja-JP` selects English headings, Simplified Chinese media text, Traditional Chinese posters, and Japanese logos. Browse categories retain the App language. Response caches include all preferences; published snapshots and existing scraped data are never rewritten. Legacy requests add no upstream work, and existing chart translations are reused when available.

### Textless portrait posters

Home media items and `/tmdb/movie/details` and `/tmdb/tv/details` expose `hasNoLogoPoster`. When it is `true`, `noLogoPoster` contains the textless portrait path and the client can overlay the available title logo. When it is `false`, use `poster_path` for portrait art. Older snapshots may keep the regular poster in `noLogoPoster`, so check the flag before showing a logo.
