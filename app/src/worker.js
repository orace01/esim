import { logger } from './lib/logger.js';
import { TrekSimDO } from './durable.js';

export { TrekSimDO };

const MAIN_OBJECT_NAME = 'treksim-main-v9';

function mainStub(env) {
  const id = env.TREKSIM.idFromName(MAIN_OBJECT_NAME);
  return env.TREKSIM.get(id);
}

async function runCronTask(stub, task) {
  try {
    const response = await stub.fetch(new Request(`https://treksim.internal/__internal/cron/${task}`, {
      method: 'POST',
      headers: { 'x-treksim-cron': '1' },
    }));
    if (!response.ok) {
      logger.error('cron.task_failed', { task, status: response.status });
    }
  } catch (error) {
    logger.error('cron.task_error', { task, code: error?.code || error?.name || 'ERROR' });
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // Les routes internes (cron) ne sont accessibles que depuis le handler scheduled.
    if (url.pathname.startsWith('/__internal/')) {
      return new Response('Not Found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
    }
    return mainStub(env).fetch(request);
  },

  async scheduled(controller, env, ctx) {
    const stub = mainStub(env);
    const cron = String(controller?.cron || '');
    const tasks = cron === '17 3 * * *' ? ['echoroam'] : ['jobs', 'mepaye'];
    ctx.waitUntil((async () => {
      for (const task of tasks) await runCronTask(stub, task);
    })());
  },
};
