import { createRuntime } from '../src/runtime.js';
import { logger } from '../src/lib/logger.js';

let runtimePromise = null;

function getRuntime() {
  if (!runtimePromise) {
    runtimePromise = Promise.resolve()
      .then(() => createRuntime({ autoSeedDemo: true }))
      .catch((error) => {
        runtimePromise = null;
        throw error;
      });
  }
  return runtimePromise;
}

export default async function handler(req, res) {
  try {
    const runtime = await getRuntime();
    await runtime.app.handler(req, res);
  } catch (error) {
    logger.error('serverless.request_failed', { code: error.code || 'SERVERLESS_ERROR' });
    if (!res.headersSent) {
      res.writeHead(500, {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end('Service temporairement indisponible.');
    } else {
      res.end();
    }
  }
}
