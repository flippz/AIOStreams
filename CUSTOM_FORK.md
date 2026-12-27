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

## Repository boundaries

Do not commit `.env` files, credentials, databases, logs, private branding, or
host-specific Compose files. Keep deployment configuration outside this fork.
