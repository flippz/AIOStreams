export const isHlsUrl = (url: string) =>
  /\.(?:m3u8|m3u)(?:[?#]|$)/i.test(url);

/** Resolve an HLS entry redirect once so the player polls its stable session URL. */
export async function resolveLiveHlsRedirect(
  url: string,
  enabled: boolean,
  headers?: Record<string, string>
): Promise<string> {
  if (!enabled || !isHlsUrl(url)) return url;

  let response: Response | undefined;
  try {
    response = await fetch(url, { cache: 'no-store', headers });
    if (!response.ok || !response.redirected || !isHlsUrl(response.url)) {
      return url;
    }

    // Dispatcharr can hold this response while its first HLS segments become
    // available. Consume the small playlist instead of aborting that cold start
    // before handing the established session URL to the player.
    await response.text();
    return response.url;
  } catch {
    // Cross-origin servers without CORS still work as before: the player opens
    // their original URL itself.
    return url;
  } finally {
    if (!response?.bodyUsed) void response?.body?.cancel().catch(() => {});
  }
}
