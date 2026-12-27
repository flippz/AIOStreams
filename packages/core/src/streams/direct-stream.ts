const DIRECT_PATH_PREFIXES = ['/live/', '/timeshift/'];

function configuredOrigin(name: string): string | undefined {
  const value = process.env[name];
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (url.pathname !== '/' || url.search || url.hash) return undefined;
    return url.origin;
  } catch {
    return undefined;
  }
}

function isDirectPath(pathname: string): boolean {
  return DIRECT_PATH_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

/**
 * Replace a configured private stream origin with its public alias.
 * Both variables must contain origins only.
 */
export function rewriteDirectStreamUrl(value: string): string {
  const sourceOrigin = configuredOrigin(
    'AIOSTREAMS_DIRECT_STREAM_SOURCE_ORIGIN'
  );
  const publicOrigin = configuredOrigin(
    'AIOSTREAMS_DIRECT_STREAM_PUBLIC_ORIGIN'
  );
  if (!sourceOrigin || !publicOrigin) return value;

  try {
    const url = new URL(value);
    if (url.origin !== sourceOrigin || !isDirectPath(url.pathname)) return value;
    return `${publicOrigin}${url.pathname}${url.search}${url.hash}`;
  } catch {
    return value;
  }
}

/** Whether a URL belongs to the configured direct public stream route. */
export function isDirectPublicStreamUrl(url: URL): boolean {
  const publicOrigin = configuredOrigin(
    'AIOSTREAMS_DIRECT_STREAM_PUBLIC_ORIGIN'
  );
  return Boolean(
    publicOrigin && url.origin === publicOrigin && isDirectPath(url.pathname)
  );
}
