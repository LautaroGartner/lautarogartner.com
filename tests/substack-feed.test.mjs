import assert from 'node:assert/strict';
import test from 'node:test';
import {createFeedHandler} from '../api/substack-feed.mjs';

async function invoke(request, method = 'GET', url = '/api/substack-feed') {
  const res = {
    headers: {},
    setHeader(key, value) { this.headers[key] = value; },
    status(code) { this.code = code; return this; },
    end(body) { this.body = body; },
  };
  await createFeedHandler(request)({method, url, headers: {cookie: 'private'}}, res);
  return res;
}

const xml = {headers: {'Content-Type': 'application/xml; charset=utf-8'}};

test('serves only the fixed public feed and forwards no credentials', async () => {
  const rss = '<rss><channel>Gärtner</channel></rss>';
  const res = await invoke(async (url, options) => {
    assert.equal(url, 'https://lautarogartner.substack.com/feed');
    assert.equal(options.redirect, 'error');
    assert.deepEqual(Object.keys(options.headers).sort(), ['Accept', 'User-Agent']);
    return new Response(rss, xml);
  });
  assert.equal(res.code, 200);
  assert.equal(res.body.toString(), rss);
  assert.equal(res.headers['Vercel-CDN-Cache-Control'], 'public, s-maxage=300');
});

test('rejects other methods and query strings before fetching', async () => {
  let calls = 0;
  const request = () => calls++;
  assert.equal((await invoke(request, 'POST')).code, 405);
  assert.equal((await invoke(request, 'GET', '/api/substack-feed?url=elsewhere')).code, 400);
  assert.equal(calls, 0);
});

test('never caches or relays upstream errors, HTML, empty or oversized responses', async () => {
  for (const request of [
    () => { throw new Error('timeout'); },
    () => new Response('blocked', {status: 403, ...xml}),
    () => new Response('<html>blocked</html>', {headers: {'Content-Type': 'text/html'}}),
    () => new Response('', xml),
    () => new Response(new Uint8Array(4 * 1024 * 1024 + 1), xml),
  ]) {
    const res = await invoke(request);
    assert.equal(res.code, 502);
    assert.equal(res.body, undefined);
    assert.equal(res.headers['Vercel-CDN-Cache-Control'], undefined);
  }
});
