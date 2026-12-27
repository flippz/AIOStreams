import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ParsedStream, StreamProxyConfig } from '../db/schemas.js';
import { evaluateProxyStream } from './proxifier.js';

function stream(url: string): ParsedStream {
  return {
    url,
    addon: { preset: { id: 'custom-addon' } },
  } as ParsedStream;
}

function proxy(id = 'stremthru'): StreamProxyConfig {
  return {
    id,
    enabled: true,
    url: 'https://proxy.example.com',
  } as StreamProxyConfig;
}

test('skips the configured direct public stream route', { concurrency: false }, () => {
  const before = process.env.AIOSTREAMS_DIRECT_STREAM_PUBLIC_ORIGIN;
  process.env.AIOSTREAMS_DIRECT_STREAM_PUBLIC_ORIGIN =
    'https://streams.example.com';
  try {
    assert.equal(
      evaluateProxyStream(
        stream('https://streams.example.com/live/u/p/42.m3u8'),
        proxy()
      ),
      'skip'
    );
  } finally {
    if (before === undefined)
      delete process.env.AIOSTREAMS_DIRECT_STREAM_PUBLIC_ORIGIN;
    else process.env.AIOSTREAMS_DIRECT_STREAM_PUBLIC_ORIGIN = before;
  }
});

test('recognises an HLS URL already generated on the proxy host', () => {
  assert.equal(
    evaluateProxyStream(
      stream('https://proxy.example.com/proxy/hls/session/index.m3u8'),
      proxy()
    ),
    'mark-proxied'
  );
});
