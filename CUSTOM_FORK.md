# Maintained custom branch

This fork keeps production-specific AIOStreams behavior reproducible without
committing production data or automatically deploying upstream releases.

## Branches

- `main` mirrors `Viren070/AIOStreams`.
- `custom` contains a small stack of independently removable fixes on top of a
  pinned upstream commit.
- `upstream-sync-*` branches are created only by the manually triggered
  **Prepare Upstream Update** workflow and target `custom` through a pull
  request.

Never merge an upstream nightly directly into production. Review the generated
pull request, require CI to pass, build an immutable image, and run the live-HLS
acceptance check before changing the production image reference.

## Custom behavior

1. Preserve a redirected live-HLS session in the browser player instead of
   repeatedly requesting an entry URL that creates a new session.
2. Preserve original Unicode title-query variants alongside transliterated
   variants.
3. Rewrite configured Xtream live/catch-up URLs to a public direct route and
   keep that route out of AIOStreams' media proxy path.

The direct route is disabled unless both variables are configured:

```env
AIOSTREAMS_DIRECT_STREAM_SOURCE_ORIGIN=http://stream-source:9191
AIOSTREAMS_DIRECT_STREAM_PUBLIC_ORIGIN=https://streams.example.com
```

Both values must be origins only. Credentials and path components stay in the
generated stream URL and must not be committed.

## Images

CI publishes images from `custom` to GitHub Container Registry with two tags:

- the exact Git commit SHA (immutable deployment/rollback reference);
- `custom-latest` (convenience only; do not use it for production pinning).

CI builds and publishes; it does **not** deploy.

## Changelog note for each build

Every image build carries a short changelog note of what changed since the
previous build, so a deploy can be reviewed without diffing commits by hand.
Write it before (or with) the build and keep it in the PR that produces it:

- scope: the upstream commits merged since the last build (count, release
  version, upstream tip SHA) plus any custom commits added or dropped;
- one line per user-facing change, marking which are upstream and which are
  fork fixes, and flagging conflict resolutions that touched custom behavior;
- the previous image tag/SHA being superseded, so rollback is one line.

Format it as a short bullet list at the top of the merge/update PR body (or a
`## Building` entry here) — not a full changelog dump; `CHANGELOG.md` already
carries upstream's own entries.

## Required update checks

Before deploying an upstream update:

1. Core tests and build.
2. Redirected live-HLS resolver tests.
3. Web typecheck, lint, and production build.
4. Full Docker image build.
5. Database backup and an immediately usable previous image reference.
6. Post-deploy health/status check.
7. Public-route acceptance: one entry request, one unique HLS session, repeated
   playlist polling, successful segment downloads, and no non-2xx responses.

Remove a custom commit when upstream contains an equivalent verified fix.

## When each custom fix can be retired

Re-check these after every upstream merge, against the *merged tree* (not the
changelog). A fix is redundant only when upstream implements the same behavior
itself; comments or workarounds do not count.

| Custom commit | Upstream equivalent to look for | Where to check |
| --- | --- | --- |
| `831c26733` fix(web): preserve redirected live HLS sessions | Any redirect/session pinning for live HLS URLs in web playback (upstream once closed an equivalent request as a workaround, not a fix) | `packages/web/src/lib/playback/` + `app/player/page.tsx` — is there `response.url`/`redirected` handling in the player path? |
| `6cf991137` fix(core): preserve Unicode title search variants | A title-query builder that emits the un-transliterated variant alongside the transliterated one | `packages/core/src/builtins/base/debrid.ts` — does every title still go through plain `cleanTitle(...)`? |
| `117040fc4` fix(core): route configured Xtream streams directly | An origin override for Xtream stream URLs, and a proxifier bypass for that route | `AIOSTREAMS_DIRECT_STREAM_*` in `packages/core/src/streams/direct-stream.ts` + the `/proxy/hls/` skip in `proxifier.ts` |

Note: upstream issue #1906 ("Support overwriting the Live TV public base URL for
Xtream") was closed pointing at `REQUEST_URL_MAPPINGS`, which the reporter said
still leaves logo URLs on the local host. That is a workaround, not an
equivalent to the direct route; keep `117040fc4` until upstream grows a real
origin override.

Watch this when merging: upstream's `useLaterSubtitles(..., { url, headers })`
now range-reads the stream endpoint to hash the video file. That read opens the
same URL the player does, so for live HLS it must receive the *resolved*
session URL — the `player/page.tsx` conflict in the 2.39.5 merge was resolved
that way. If a future merge drops that, live playback can mint a second
session for subtitle lookups.

## Repository boundaries

Do not commit `.env` files, credentials, databases, logs, private branding, or
host-specific Compose files. Keep deployment configuration outside this fork.
