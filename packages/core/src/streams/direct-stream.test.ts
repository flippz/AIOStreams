import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  isDirectPublicStreamUrl,
  rewriteDirectStreamUrl,
} from './direct-stream.js';

const SOURCE = 'AIOSTREAMS_DIRECT_STREAM_SOURCE_ORIGIN';
const PUBLIC = 'AIOSTREAMS_DIRECT_STREAM_PUBLIC_ORIGIN';

async function withOrigins(run: () => void | Promise<void>): Promise<void> {
  const beforeSource = process.env[SOURCE];
  const beforePublic = process.env[PUBLIC];
  process.env[SOURCE] = 'http://stream-source:9191';
  process.env[PUBLIC] = 'https://streams.example.com';
  try {
    await run();
  } finally {
    if (beforeSource === undefined) delete process.env[SOURCE];
    else process.env[SOURCE] = beforeSource;
    if (beforePublic === undefined) delete process.env[PUBLIC];
    else process.env[PUBLIC] = beforePublic;
  }
}

test('rewrites only configured live and catch-up URLs', { concurrency: false }, async () => {
  await withOrigins(() => {
    assert.equal(
      rewriteDirectStreamUrl('http://stream-source:9191/live/u/p/42.m3u8?x=1'),
      'https://streams.example.com/live/u/p/42.m3u8?x=1'
    );
    assert.equal(
      rewriteDirectStreamUrl('http://stream-source:9191/timeshift/u/p/60/2026/42.ts'),
      'https://streams.example.com/timeshift/u/p/60/2026/42.ts'
    );
    assert.equal(
      rewriteDirectStreamUrl('http://stream-source:9191/player_api.php'),
      'http://stream-source:9191/player_api.php'
    );
    assert.equal(
      rewriteDirectStreamUrl('http://another-source:9191/live/u/p/42.m3u8'),
      'http://another-source:9191/live/u/p/42.m3u8'
    );
  });
});

test('recognises only the configured public stream route', { concurrency: false }, async () => {
  await withOrigins(() => {
    assert.equal(
      isDirectPublicStreamUrl(
        new URL('https://streams.example.com/live/u/p/42.m3u8')
      ),
      true
    );
    assert.equal(
      isDirectPublicStreamUrl(
        new URL('https://streams.example.com/player_api.php')
      ),
      false
    );
    assert.equal(
      isDirectPublicStreamUrl(
        new URL('https://other.example.com/live/u/p/42.m3u8')
      ),
      false
    );
  });
});

test('leaves URLs unchanged when direct routing is not fully configured', {
  concurrency: false,
}, () => {
  delete process.env[SOURCE];
  delete process.env[PUBLIC];
  const value = 'http://stream-source:9191/live/u/p/42.m3u8';
  assert.equal(rewriteDirectStreamUrl(value), value);
});
