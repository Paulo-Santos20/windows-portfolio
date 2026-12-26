const isFrameBlocked = (headers, targetUrl, parentOrigin) => {
  const target = new URL(targetUrl);
  const parentHost = parentOrigin ? new URL(parentOrigin).hostname.toLowerCase() : '';
  const xfo = (headers.get('x-frame-options') || '').toLowerCase();

  if (xfo.includes('deny')) return true;
  if (xfo.includes('sameorigin') && parentHost !== target.hostname.toLowerCase()) return true;

  const csp = (headers.get('content-security-policy') || '').toLowerCase();
  const frameAncestors = csp.match(/frame-ancestors([^;]*)/);
  if (!frameAncestors) return false;

  const sources = frameAncestors[1].trim();
  if (!sources) return false;
  if (sources.includes('*')) return false;
  if (sources.includes("'none'")) return true;
  if (parentHost && sources.includes(parentHost)) return false;
  if (sources.includes("'self'") && parentHost === target.hostname.toLowerCase()) return false;
  return true;
};

// Keep the endpoint from probing loopback/private hosts on behalf of visitors.
const isPrivateHost = (hostname) => {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) return true;
  if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(host)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(host)) return true;
  return host === '::1' || /^(fc|fd|fe80)/.test(host);
};

export default async function handler(req, res) {
  const query = new URL(req.url, 'http://localhost').searchParams;
  const targetUrl = query.get('url');
  let blocked = false;

  if (targetUrl && /^https?:\/\//i.test(targetUrl)) {
    try {
      const { hostname } = new URL(targetUrl);
      if (!isPrivateHost(hostname)) {
        const response = await fetch(targetUrl, {
          redirect: 'follow',
          headers: { 'user-agent': 'Mozilla/5.0' },
          signal: AbortSignal.timeout(8000),
        });
        await response.body?.cancel();
        blocked = isFrameBlocked(response.headers, targetUrl, req.headers.origin);
      }
    } catch {
      blocked = false;
    }
  }

  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ blocked }));
}
