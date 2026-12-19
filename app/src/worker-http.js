// Convertit une requête Fetch (Workers) vers l'interface req/res attendue par src/app.js.
export async function handleFetchRequest(app, request) {
  const url = new URL(request.url);
  const headers = {};
  for (const [key, value] of request.headers) headers[key.toLowerCase()] = value;

  let bodyPromise = null;
  const loadBody = () => {
    if (!bodyPromise) bodyPromise = request.arrayBuffer().then((buffer) => Buffer.from(buffer));
    return bodyPromise;
  };

  const req = {
    url: `${url.pathname}${url.search}`,
    method: request.method,
    headers,
    socket: { remoteAddress: headers['cf-connecting-ip'] || 'unknown' },
    async *[Symbol.asyncIterator]() {
      const body = await loadBody();
      if (body.length) yield body;
    },
  };

  let status = 200;
  let responseHeaders = {};
  let responseBody = null;
  let sent = false;
  let destroyed = false;

  const res = {
    get headersSent() { return sent; },
    writeHead(code, values = {}) {
      status = code;
      responseHeaders = values || {};
      sent = true;
    },
    end(body) {
      if (body !== undefined && body !== null) responseBody = body;
      sent = true;
    },
    destroy() { destroyed = true; },
  };

  await app.handler(req, res);

  if (destroyed && !sent) {
    return new Response('Service indisponible', { status: 500, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }

  const outHeaders = new Headers();
  for (const [key, value] of Object.entries(responseHeaders)) {
    if (value === undefined || value === null) continue;
    if (key.toLowerCase() === 'set-cookie') {
      const list = Array.isArray(value) ? value : [value];
      for (const cookie of list) outHeaders.append('set-cookie', String(cookie));
    } else {
      outHeaders.set(key, String(value));
    }
  }

  if (status === 101 || status === 204 || status === 205 || status === 304) {
    return new Response(null, { status, headers: outHeaders });
  }
  return new Response(responseBody ?? '', { status, headers: outHeaders });
}
