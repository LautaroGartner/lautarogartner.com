// Fetch only our public RSS feed. Never forward caller headers, cookies or query parameters.
const feed = 'https://lautarogartner.substack.com/feed';
const maxBytes = 4 * 1024 * 1024;

export function createFeedHandler(request = fetch) {
  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Robots-Tag', 'noindex');
    res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      return res.status(405).end();
    }
    if (req.url.includes('?')) return res.status(400).end();

    try {
      const response = await request(feed, {
        redirect: 'error',
        signal: AbortSignal.timeout(15000),
        headers: {
          'User-Agent': 'lautarogartner.com/1.0',
          Accept: 'application/rss+xml, application/xml, text/xml',
        },
      });
      if (response.status !== 200 || !/^(application\/(rss\+)?xml|text\/xml)\b/i.test(response.headers.get('content-type'))) {
        await response.body?.cancel();
        return res.status(502).end();
      }
      const chunks = [];
      let size = 0;
      for await (const chunk of response.body) {
        size += chunk.length;
        if (size > maxBytes) return res.status(502).end();
        chunks.push(chunk);
      }
      if (!size) return res.status(502).end();
      res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
      res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=300');
      return res.status(200).end(Buffer.concat(chunks));
    } catch {
      return res.status(502).end();
    }
  };
}

export default createFeedHandler();
