/* eslint-disable lingui/no-unlocalized-strings -- test descriptions are not UI copy */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { resolveLiveHlsRedirect } from './live-hls-url';

function response(url: string, redirected: boolean): Response {
  const result = new Response('#EXTM3U\n', { status: 200 });
  Object.defineProperties(result, {
    url: { value: url },
    redirected: { value: redirected },
  });
  return result;
}

afterEach(() => vi.unstubAllGlobals());

describe('resolveLiveHlsRedirect', () => {
  it('returns the final session playlist after a redirect', async () => {
    const final = 'https://tv.example/proxy/hls/session/index.m3u8';
    const playlist = response(final, true);
    const fetch = vi.fn().mockResolvedValue(playlist);
    vi.stubGlobal('fetch', fetch);

    await expect(
      resolveLiveHlsRedirect(
        'https://tv.example/live/user/password/4901.m3u8',
        true
      )
    ).resolves.toBe(final);
    expect(fetch).toHaveBeenCalledOnce();
    expect(playlist.bodyUsed).toBe(true);
  });

  it('uses required source headers for the one-time probe', async () => {
    const original = 'https://tv.example/live/channel.m3u8';
    const headers = { Referer: 'https://guide.example/' };
    const fetch = vi.fn().mockResolvedValue(response(original, false));
    vi.stubGlobal('fetch', fetch);

    await resolveLiveHlsRedirect(original, true, headers);

    expect(fetch).toHaveBeenCalledWith(original, {
      cache: 'no-store',
      headers,
    });
  });

  it('keeps an ordinary non-redirected live playlist URL', async () => {
    const original = 'https://tv.example/live/channel.m3u8';
    const fetch = vi.fn().mockResolvedValue(response(original, false));
    vi.stubGlobal('fetch', fetch);

    await expect(resolveLiveHlsRedirect(original, true)).resolves.toBe(original);
  });

  it('does not probe when resolving is disabled or the URL is not HLS', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);

    await expect(
      resolveLiveHlsRedirect('https://tv.example/live/channel.m3u8', false)
    ).resolves.toBe('https://tv.example/live/channel.m3u8');
    await expect(
      resolveLiveHlsRedirect('https://tv.example/live/channel.ts', true)
    ).resolves.toBe('https://tv.example/live/channel.ts');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('falls back to the original URL when the browser cannot probe it', async () => {
    const original = 'https://cross-origin.example/live/channel.m3u8';
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('CORS')));

    await expect(resolveLiveHlsRedirect(original, true)).resolves.toBe(original);
  });
});
