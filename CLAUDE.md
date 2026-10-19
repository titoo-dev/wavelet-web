# Project: wavelet

Music download/streaming app built with Next.js 16, React 19, Prisma 7, Zustand, Tailwind 4. Hosted on Vercel — everything runs inside Next.js, no external Node service (setup: `docs/vercel.md`).

## Next.js 16 — Breaking Changes

This project uses Next.js 16 which has breaking changes from earlier versions. **Do not rely on training data for Next.js APIs.** Use Context7 MCP (`resolve-library-id` → `query-docs`) to look up any Next.js API before writing code.

## Stack

- **Frontend**: Next.js 16 (app router), React 19, Zustand stores, Tailwind CSS 4, shadcn/ui, Motion
- **Backend**: Next.js API routes (`src/app/api/v1/`) on Vercel Functions (Fluid compute). Background work after a response goes through `after()` — a bare fire-and-forget promise is frozen when the response ends.
- **Database**: PostgreSQL (Neon via Vercel Marketplace) through Prisma 7 + `pg` pool attached with `attachDatabasePool` (schema at `prisma/schema.prisma`; migrations in `prisma/migrations/` are applied by `prisma migrate deploy` during the Vercel build — create new ones with `npm run db:migrate`)
- **Storage**: private Cloudflare R2 buckets (`wavelet-music` prod/preview, `wavelet-music-dev` dev; `R2_*` env vars) — writes via `R2StorageProvider` (`src/lib/wavelet/storage/`, signed with `aws4fetch` in `r2.ts`), reads/presigned URLs via `src/lib/object-stream.ts`. Moved off Vercel Blob after its Hobby quota suspended the stores (setup: `docs/vercel.md`). `/tmp` is the only writable path. New copies are keyed `tracks/{trackId}/{bitrate}{ext}` (legacy rows keep their `music/…` path; run `npx tsx scripts/repair-stored-track-keys.ts --apply` once to drop legacy rows that share an object). Which cached copy a play gets is decided in one place: `storage/cached-copy.ts`. A daily Vercel Cron hits `GET /api/v1/internal/gc` (needs `CRON_SECRET`, no-op without it).
- **Streaming engine** (`src/lib/wavelet/`): `decryption.ts` opens the Deezer CDN with ranges, timeouts and truncation checks (`stripe.ts` = pure BF_CBC_STRIPE maths); `progressive-stream.ts` spools persisting plays to `/tmp` first (the HTTP response tails the spool) and uploads after; same-instance followers share the spool, other instances see the `PersistLease` row and stream live. Live checks: `npx tsx scripts/smoke-deezer.ts 3135556 1` (needs `WAVELET_SERVICE_ARL`) and `scripts/e2e-progressive-persist.ts` (throwaway DB + dev bucket).
- **Secrets**: Deezer ARLs are stored encrypted (`src/lib/secret-box.ts`, key `WAVELET_ENCRYPTION_KEY` else derived from `BETTER_AUTH_SECRET` — keep it identical across environments sharing the DB). Every Deezer HTTP call goes through `src/lib/deezer/http.ts` (timeouts, bounded retries, redacted logs).
- **Auth**: better-auth (`src/lib/auth.ts`, `src/lib/auth-client.ts`)

## Design language — Geist minimal + the mobile app's expressive layer

The base stays Vercel / Geist: monochrome surfaces, hairline borders, the sticky glass header with its nav, Geist semibold with tight tracking, one blue accent (`--highlight`) for focus and now-playing. On top of it sit the "stunning" moments of the Flutter client (`~/dev/wavelet`): when you build or touch UI, add them rather than replacing the base.

- **Expressive layer** (`src/components/expressive`, reuse first): `HeroBanner` (aurora + drifting `ArtworkWall`, white copy, `HeroTitle` with the sky → indigo → pink `.brand-text` line), `CoverTheme` (re-themes a subtree's accents from artwork via `.cover-theme`; maths in `lib/cover-palette.ts`), `CollectionScaffold` (album / playlist / artist hero), `PageHero` + `TonalPill` (edge-bleed list-page hero with veiled `ArtworkWall` and tonal stat pills — Library, Playlists), `ArtCarousel` / `CardCarousel`, `BigPlayButton` (glowing), `QuickTile`, `FilterPills`, `SlidingSegments`, `SectionTitle`, `Medallion` (empty states), motion tokens (`DUR`, `EASE`, `entrance(i)`, `swap`).
- **M3 Expressive tokens**: shape scale `rounded-m3-{xs,sm,md,lg,lg-plus,xl,xl-plus,xxl}` (4 → 48px, `globals.css`), motion-physics springs `M3_SPRING.{fast,default,slow}{Spatial,Effects}` (`expressive/motion.ts` — spatial may overshoot, effects never), wavy progress `motion/WavyProgress`.
- **Tokens** (`src/app/globals.css`): the shadcn tokens are the Geist palette; the extra roles (`surface-{low,container,high,highest}`, `primary-container`, `tertiary-container`, `.bg-tonal-gradient`) are neutral greys and faint brand tints that `.cover-theme` swaps for artwork colours. `.type-display` / `.type-eyebrow` for hero titles and eyebrows. Don't name custom utilities `text-*` — `cn()` (tailwind-merge) drops them.
- Heroes bleed to the viewport edges with `mx-[calc(50%-50vw)] px-[calc(50vw-50%)]` (`html` has `overflow-x: clip`); sticky sub-bars sit at `top-[var(--header-h)]` (the whole header, nav row included on phones).

## Project Map

```
src/
├── app/
│   ├── (auth)/              # Login flow
│   ├── (main)/              # Main app pages (home, search, playlists, albums, settings)
│   ├── api/auth/[...all]/   # better-auth handler
│   ├── api/v1/              # API — library, search, shares, streaming, internal/gc (cron)
│   │   └── _lib/helpers.ts  # Shared helpers (ok, fail, handleError, requireDeezerAndApp, requireAdmin)
│   ├── launch/              # Public launch page (always dark: hero wave, film, pinned tour, bento, web + Android, sign-up); assets in public/launch/
│   └── share/t/[shareId]/   # Public share player + OG image
├── components/
│   ├── audio/               # Player (floating pill, bottom-center), MiniPlayer (preview pill), FullscreenPlayer, SeekBar
│   │   └── engine/          # Pure, tested pieces of AudioEngine.tsx (source policy, timers, prefetch, handoff, loudness, media session)
│   ├── layout/              # AppHeader (glass top bar: nav + ⌘K trigger)
│   ├── expressive/          # Design kit mirroring the Flutter app (heroes, pills, carousels, CoverTheme, CollectionScaffold)
│   ├── command/             # CommandPalette — ⌘K search + downloads (single entry point)
│   ├── cards/               # MediaCard grid cards (hover play / download)
│   ├── motion/              # Motion-driven SVG primitives (PlayPauseIcon, ProgressRing, …)
│   ├── playlists/           # AddToPlaylist
│   ├── tracks/              # ShareButton, ShareDialog, TrackActionSheet
│   └── ui/                  # shadcn primitives (IGNORED — generated, rarely modified)
├── hooks/                   # usePrefetch, useLibrary, useUserPreferences, useKeyboardShortcuts, …
├── lib/
│   ├── wavelet/              # Streaming engine (decryption + stripe maths, progressive-stream, tagger, settings)
│   │   ├── cache/           # Per-user gw track cache, album metadata cache, per-IP rate limit
│   │   ├── config-store/    # Global settings on the Prisma `Config` table
│   │   ├── storage/         # R2 provider + client (r2.ts), cached-copy selection, persist lease, GC, key repair
│   │   ├── types/           # Track, Album, Artist, Playlist, Settings
│   │   └── utils/           # Crypto, bitrate selection, image download
│   ├── deezer/              # Deezer API client (http policy, api, gw, public-user, schemas)
│   ├── deezer-session.ts    # Single-flight Deezer login per user (stored ARL + child account)
│   ├── secret-box.ts        # AES-256-GCM for secrets at rest (ARL)
│   ├── auth.ts              # Server-side auth config
│   ├── auth-client.ts       # Client-side auth
│   ├── prisma.ts            # Prisma client singleton
│   ├── object-stream.ts     # R2 head / proxied stream / presigned URLs
│   └── server-state.ts      # Shared server state
├── stores/                  # Zustand: useAppStore, usePlayerStore, useQueueStore, etc.
└── utils/                   # api helpers, volume adjustment, misc helpers
scripts/                     # DB check, icon generation (`npm run icons`), streaming tasks
prisma/schema.prisma         # Database schema
```

## Commands

```bash
npm run dev          # Next.js dev server
npm run build        # Production build
npm run lint         # ESLint
npm run studio       # Prisma Studio
npm test             # Vitest one-shot
npm run test:watch   # Vitest watch mode
npm run test:coverage # Coverage with thresholds (gate used by CI)
npm run openapi      # Regenerate openapi.json (scripts/generate-openapi.mjs) — update it when a v1 route changes
npm run openapi:dart # Regenerate the Dart client in clients/dart (Docker + Dart SDK)
npm run e2e          # Browser checks of the critical flows + gapless on a production build (Docker, Chrome, Deezer, dev R2 — see e2e/README.md)
```

Run `npm run e2e` before merging changes to playback, streaming routes, auth or storage: it is not part of CI (it plays real Deezer tracks and writes to the dev R2 bucket, then cleans up).

If `tsc --noEmit` reports errors in `pathtemplates.ts` / `Track.ts`, delete `tsconfig.tsbuildinfo` first: a stale incremental file produces them, not the code.

## Testing & Regression Prevention

This project uses **Vitest 4** + **vitest-mock-extended** for tests. Config at `vitest.config.ts`. Reusable helpers in `src/test/helpers/` (`nextRequest.ts`, `mockPrisma.ts`, `mockAuth.ts`). Reference test to mirror: `src/app/api/v1/stream-url/[trackId]/route.test.ts`.

CI runs on every PR (`.github/workflows/ci.yml`): tests + coverage gate + `tsc --noEmit` + ESLint. Coverage thresholds: lines 90, branches 85, functions 90, statements 90 (global, scoped to the modules locked in — see `vitest.config.ts` `include`).

### Locked-in surface (do not regress without a passing replacement test)

| Domain | Source | Test |
|---|---|---|
| Player store | `src/stores/usePlayerStore.ts` | `usePlayerStore.test.ts` (71 tests) |
| Preview store | `src/stores/usePreviewStore.ts` | `usePreviewStore.test.ts` (14 tests) |
| Track-action sheet | `src/stores/useTrackActionStore.ts` | `useTrackActionStore.test.ts` (5 tests) |
| Library logic | `src/lib/library.ts` | `library.test.ts` (26 tests) |
| API auth guards (+ admin guard, generic 500 message) | `src/app/api/v1/_lib/helpers.ts` | `helpers.test.ts` (54 tests) |
| Streaming routes | `src/app/api/v1/stream{,-progressive,-url}/[trackId]/route.ts` | `route.test.ts` (32 tests) |
| Library routes | `src/app/api/v1/library/*` | `route.test.ts` (50 tests) |
| Recent plays | `src/app/api/v1/recent-plays/**` | `route.test.ts` (26 tests) |
| Preferences | `src/app/api/v1/preferences/route.ts` | `route.test.ts` (11 tests) |
| Download queue | `src/stores/useDownloadStore.ts`, `src/lib/download.ts` | `useDownloadStore.test.ts`, `download.test.ts` |
| ⌘K palette | `src/components/command/CommandPalette.tsx`, `src/stores/useCommandStore.ts` | `CommandPalette.test.tsx`, `useCommandStore.test.ts` |
| Theme | `src/lib/theme.ts` | `theme.test.ts` |
| Keyboard shortcuts | `src/hooks/useKeyboardShortcuts.ts` | `useKeyboardShortcuts.test.ts` |
| Player seek bar | `src/components/audio/SeekBar.tsx` | `SeekBar.test.tsx` (+ `Player.test.tsx`) |
| Seeking on the live stream | `src/lib/seek.ts` (used by `AudioEngine.tsx` seek / resume paths) | `seek.test.ts` |
| DB connection string | `src/lib/db-url.ts` (used by `prisma.ts`) | `db-url.test.ts` |
| Fullscreen wave seek | `src/components/audio/WaveSeek.tsx`, `src/lib/wave.ts`, `src/lib/spectrum.ts` | `WaveSeek.test.tsx`, `wave.test.ts`, `spectrum.test.ts` (+ `FullscreenPlayer.test.tsx`) |
| Stream failure diagnosis | `src/lib/stream-failure.ts` (used by `AudioEngine.tsx` give-up path) | `stream-failure.test.ts` |
| Logo / icons | `src/lib/logo.ts` (shared by `LogoMark`, OG image, `scripts/generate-icons.ts`) | `logo.test.ts` |
| Object storage (R2) | `src/lib/object-stream.ts`, `src/lib/wavelet/storage/{objects,r2,R2StorageProvider}.ts` | `object-stream.test.ts`, `objects.test.ts`, `R2StorageProvider.test.ts` |
| Progressive persist pipeline (disk-first spool: the writer never waits for a listener, tail readers follow their client; preview / live keep backpressure; truncation never persists; untagged upload when enrichment fails; `tracks/{trackId}/{bitrate}` keys) + download-lock TTL / follower hand-off + `PersistLease` | `src/lib/wavelet/{tee-pump,progressive-stream}.ts`, `src/lib/wavelet-app.ts`, `src/lib/wavelet/storage/persist-lease.ts` | `tee-pump.test.ts`, `progressive-stream.test.ts`, `wavelet-app.test.ts`, `persist-lease.test.ts` (+ live: `scripts/e2e-progressive-persist.ts`) |
| Deezer stream decryption (BF_CBC_STRIPE, decoded byte ranges + probe cache, truncation → `TruncatedStreamError`, CDN connect/response/idle timeouts, one retry before the first byte) | `src/lib/wavelet/{decryption,stripe,stream-errors}.ts`, `src/lib/wavelet/utils/crypto.ts` | `decryption.test.ts`, `stripe.test.ts`, `utils/crypto.test.ts` (+ live: `npx tsx scripts/smoke-deezer.ts 3135556 1`) |
| Streaming routes v2 (Range 206/416 on the live stream, `?probe=1`, `?prefetch=1` → 404 NOT_CACHED, `expiresAt`, head prefetch sized in seconds) | `src/app/api/v1/stream{,-progressive,-url,-warm}/**`, `stream-progressive/_lib/{play,head}.ts` | `route.test.ts` ×4, `play.test.ts`, `head.test.ts` |
| Cached-copy selection (quality rank, licence cap, `requestedBitrate`) | `src/lib/wavelet/storage/cached-copy.ts` | `cached-copy.test.ts` |
| Storage GC + eviction guards (grace period, lease, shared-object guard) | `src/lib/wavelet/storage/{gc,key-repair}.ts`, `src/app/api/v1/internal/gc/route.ts`, `library.ts` `maybeEvictFile` / `forceEvictFile` | `gc.test.ts`, `key-repair.test.ts`, `internal/gc/route.test.ts`, `library.test.ts` |
| Public share stream (cached copy by trackId, lease/follower fallback, per-IP limit, honest play count) | `src/app/api/v1/shares/[shareId]/stream/route.ts`, `src/lib/wavelet/cache/rate-limit.ts` | `route.test.ts`, `rate-limit.test.ts` |
| Share links (metadata from Deezer else sanitized client values, Deezer-only covers, one live link per user + track, expired links never reused / never anchor files / purged after 30 days, `INVALID_EXPIRY`, public GET without avatar, `private, no-cache` stream, store drops expired links and resets on sign-out, OG font bundled, public player errors / no preload) | `src/app/api/v1/shares/{route,[shareId]/route}.ts`, `src/lib/share-meta.ts`, `src/stores/useShareStore.ts`, `src/app/share/t/[shareId]/{page,SharePlayer,opengraph-image,og-font}.tsx?`, `src/components/tracks/ShareDialog.tsx` | `route.test.ts` ×2, `share-meta.test.ts`, `useShareStore.test.ts`, `SharePlayer.test.tsx`, `opengraph-image.test.tsx`, `expired.test.tsx`, `og-font.test.ts`, `ShareDialog.test.tsx` |
| Deezer client hardening (timeouts, bounded retries, typed network errors, licence refusal → `WrongLicense`, secret-free logs) | `src/lib/deezer/{http,gw,api,deezer,errors,public-user}.ts`, `src/lib/log-safe.ts` | `http.test.ts`, `gw.test.ts`, `api.test.ts`, `deezer.test.ts`, `public-user.test.ts`, `log-safe.test.ts` |
| Bitrate selection (falls back only when a format is really unavailable) | `src/lib/wavelet/utils/getPreferredBitrate.ts` | `getPreferredBitrate.test.ts` |
| Deezer sessions + encrypted ARL (single-flight login, persisted child account) | `src/lib/deezer-session.ts`, `src/lib/secret-box.ts`, `src/lib/server-state.ts` | `helpers.test.ts`, `secret-box.test.ts`, `server-state.test.ts` |
| Auth + settings routes (no `license_token` in responses; admin-only server quality via `WAVELET_ADMIN_EMAILS`; authenticated settings POST) | `src/app/api/v1/auth/{login-arl,login-email,change-account,connect}/route.ts`, `src/app/api/v1/settings/{route,quality/route}.ts` | `route.test.ts` ×6 |
| Config store on Prisma (no runtime DDL) | `src/lib/wavelet/config-store/PostgresConfigStore.ts` | `PostgresConfigStore.test.ts` |
| Player engine (source policy, presigned cache + re-sign, guarded timers, per-track session, prefetch that never persists, head handoff, loudness, media session, sign-out reset) | `src/components/audio/engine/*.ts`, `src/components/audio/AudioEngine.tsx` | `engine/*.test.ts`, `AudioEngine.test.tsx` |
| Gapless runs (setting `gapless`, off by default; cached MP3s only): LAME tag parser (`Lame3.100` too), MSE timeline (decoder delay 0 in Chrome, window closed on a frame boundary), deck pump (chunked appends under a 10 MB budget, seek re-append, quota / failure → plain path), run policy | `src/components/audio/engine/{mp3-gapless,gapless-timeline,gapless-deck,gapless-policy}.ts` (+ wiring in `AudioEngine.tsx`) | `mp3-gapless.test.ts` (real Deezer headers in `src/test/fixtures/mp3-heads.ts`), `gapless-timeline.test.ts`, `gapless-deck.test.ts` (fake MSE: `src/test/helpers/fake-mse.ts`), `gapless-policy.test.ts`, `AudioEngine.test.tsx` "gapless runs" |
| Audio cache + Service Worker (one-transaction IndexedDB, LRU plan, read-only worker, Range maths) | `src/lib/audio-cache.ts`, `public/sw.js` (vm sandbox: listed, not measured by coverage) | `audio-cache.test.ts`, `audio-cache.idb.test.ts`, `service-worker.test.ts` |
| Web Audio volume + prefetch budget | `src/utils/{audio-context,adjust-volume}.ts`, `src/lib/prefetch-budget.ts`, `src/hooks/usePrefetch.ts` | `audio-context.test.ts`, `prefetch-budget.test.ts`, `usePrefetch.test.ts` |
| Cover palette (CoverTheme seed) | `src/lib/cover-palette.ts` | `cover-palette.test.ts` |
| Home discover parsing | `src/lib/discover.ts` (used by `hooks/useDiscover.ts`) | `discover.test.ts` |
| Bearer auth (native clients) | `src/lib/auth.ts` (better-auth `bearer()` plugin) | `auth.test.ts` |
| Lyrics lookup (LRCLIB get → Deezer → scored search) | `src/lib/lyrics/{match,lrc,deezer-sync,resolve,cache}.ts`, `src/app/api/v1/lyrics/[trackId]/route.ts`, `src/stores/useLyricsStore.ts` | `match.test.ts`, `lrc.test.ts`, `resolve.test.ts`, `cache.test.ts`, `route.test.ts`, `useLyricsStore.test.ts` |
| Spotify import (≤ 1000 tracks: read → match in batches of 50 → save; runs on after the dialog closes) | `src/lib/spotify/{import,import-run,link-input}.ts`, `src/stores/useSpotifyImportStore.ts`, `src/app/api/v1/playlists/import/spotify/{playlist,match,save}/route.ts`, `src/components/motion/WavyProgress.tsx`, `components/playlists/SpotifyLinksField.tsx` (one item per pasted link) (UI: `components/playlists/ImportSpotifyDialog.tsx` + `ImportStage.tsx`, mounted in `(main)/layout.tsx`) | `import.test.ts`, `import-run.test.ts`, `useSpotifyImportStore.test.ts`, `route.test.ts` ×3, `WavyProgress.test.tsx`, `ImportStage.test.tsx`, `link-input.test.ts`, `SpotifyLinksField.test.tsx` |
| Launch sign-ups (/launch page: lower-cased email stored once, `already` on repeat, honeypot, 6 / 10 min per address, Resend mail after the response once per address) + M3 shape morph maths | `src/lib/launch/signup.ts`, `src/app/api/v1/launch/signup/route.ts`, `src/app/launch/_lib/shapes.ts` | `signup.test.ts`, `route.test.ts`, `shapes.test.ts` |
| Artist / album links (id, else name / title fallback) | `src/lib/entity-links.ts`, `src/components/links/EntityLink.tsx`, `src/components/audio/leave-player.ts` (resolved by `artist/page.tsx` `?name=`, `album/page.tsx` `?title=`) | `entity-links.test.ts`, `EntityLink.test.tsx`, `leave-player.test.ts` |

### Fix-bug-once strategy (read this before fixing anything)

**Every bug fix must ship with a failing-then-passing test.** No exceptions. The workflow is:

1. **Reproduce the bug as a test first.** Before touching the source, write a test that captures the exact failure (status code, error message, redirect target, store state, whatever the symptom is). The test must fail.
2. **Fix the source.**
3. **Re-run the test — it must now pass.** Then run the whole suite to make sure nothing else broke.
4. **Name the test after the bug.** e.g. `it("does not redirect to /stream when S3 is unreachable (was: 500 ENOTFOUND in Network tab)")`. The "was:" tag makes the test self-documenting and grep-able when the same symptom returns.

This is non-negotiable for the locked-in modules above — CI enforces it via the coverage gate (a regression in those modules would have to delete an existing test, which is visible in the diff).

For new code outside the locked-in surface, write at minimum one test per branch you add. If you add a new error code path, write a test for it in the same PR. Untested new code is a future bug waiting to be re-fixed.

### When you find a non-blocking quirk

If you spot behavior that looks wrong but is intentional (or you don't have time to fix it), **lock it in with a test** that asserts the current behavior, plus a `// TODO:` comment explaining what the right behavior would be. This way:
- The current behavior can't silently change.
- The test fails the moment someone "fixes" it without updating the test — forcing them to consciously decide what the new contract should be.

Examples already in the suite (search for `TODO` in `*.test.ts`):
- `library/tracks` GET treats `limit=0` as default 100 instead of clamping to 1.
- `recent-plays` GET treats `limit=0` as default 50.
- `library/status` POST silently coerces non-array `trackIds`/`albumIds` to `[]` instead of 400.

### Out of scope (still to be locked)

- `AudioEngine.tsx` React wiring end-to-end in a real browser (the pure helpers live in `components/audio/engine/` and are tested; `AudioEngine.test.tsx` drives a fake `<audio>`). Plan: Playwright for the full flow, incl. iOS Safari background playback.
- Routes: `playlists/**`, `search/**`, `content/**`, `auth/logout`.
- Deezer client remainder: `gw.ts` / `api.ts` / `utils.ts` page parsers (retry/timeout policy is locked; the mappers are not), `wavelet-app.ts` settings code.
- Stores: `useAuthStore`, `useAppStore`, `useLoginStore`, `useErrorStore`.

When you finish locking in any of the above, append it to the table above and to `vitest.config.ts` `coverage.include`.

## Database Models (Prisma)

```
User            ── 1:many ── Session, Account, Playlist, SavedTrack, Album, FollowedArtist, SharedTrack, RecentPlay
                ── 1:1 ──── UserSettings (JSON blob), UserPreferences (JSON blob), DeezerCredential
DeezerCredential── encrypted ARL (enc:v1), licence flags (canStreamHq / canStreamLossless), childAccount
Config          ── key/value store (userId + key composite PK, JSON value) — global settings (server-wide maxBitrate, …)
Playlist        ── 1:many ── PlaylistTrack (trackId, title, artist, album, coverUrl, position)
StoredTrack     ── global file cache (trackId + bitrate unique), shared across users; storagePath tracks/{trackId}/{bitrate}{ext}
                   for new copies; requestedBitrate = the licence-capped quality asked for when it was persisted
                ── 1:many ── SharedTrack
PersistLease    ── (trackId, bitrate) lease of an in-flight progressive persist, expiresAt-based takeover
SharedTrack     ── public share links (shareId unique; one per userId + trackId), optional expiresAt (expired links purged after 30 days), play counter
Album / AlbumTrack, SavedTrack, RecentPlay ── per-user library; they ref-count StoredTrack files (see library.ts)
TrackMatch      ── Spotify → Deezer match cache
Verification    ── better-auth verification tokens
LaunchSignup    ── /launch emails (email unique, platform android | web, source, sentAt once the download link went out)
```

## Conventions

- API routes live in `src/app/api/v1/` (versioned). The legacy non-v1 routes are gone; only `src/app/api/auth/[...all]` (better-auth) sits outside v1.
- State management: Zustand stores in `src/stores/`
- UI components: shadcn/ui in `src/components/ui/`, app components alongside their feature
- Wavelet core logic is self-contained in `src/lib/wavelet/` — modify carefully
- Storage is abstracted via StorageProvider interface (`src/lib/wavelet/storage/`)

## Token-Optimized Navigation

Many internal files are in `.claudeignore` to save tokens. Only **entry points** are indexed.

### Always visible (entry points)
| Module | Visible files | Purpose |
|--------|--------------|---------|
| wavelet | `index.ts`, `settings.ts`, `decryption.ts`, `stripe.ts`, `progressive-stream.ts`, `tagger.ts` | Streaming engine |
| wavelet/types | `index.ts`, `Track.ts`, `Album.ts` | Domain models |
| wavelet/storage | `index.ts`, `StorageProvider.ts`, `factory.ts`, `objects.ts`, `r2.ts`, `R2StorageProvider.ts`, `cached-copy.ts`, `persist-lease.ts`, `gc.ts` | Storage abstraction + Cloudflare R2 |
| wavelet/config-store | `index.ts`, `ConfigStore.ts` | Config abstraction |
| deezer | `index.ts`, `http.ts`, `deezer.ts`, `api.ts`, `gw.ts` | Deezer API client |
| components/ui | `cover-image.tsx` only | Custom UI (shadcn primitives ignored) |

### Ignored (read on-demand when modifying)
- `wavelet/utils/*` — internal helpers (crypto, paths, bitrate, images)
- `wavelet/config-store/PostgresConfigStore.ts` — concrete implementation (Prisma)
- `wavelet/types/{Artist,Playlist,Lyrics,Picture,CustomDate,listener,Settings}.ts` — secondary models
- `wavelet/errors.ts`, `deezer/{types,utils,errors,store,schema/*}.ts` — internals
- `components/ui/*.tsx` — shadcn generated primitives
