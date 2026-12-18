const REDACT = /(authorization|cookie|password|secret|token|api[_-]?key|card|otp|mfa)/i;

function clean(value) {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') return value.slice(0, 300);
  if (Array.isArray(value)) return value.map(clean);
  if (typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = REDACT.test(k) ? '[redacted]' : clean(v);
    }
    return out;
  }
  return value;
}

function write(level, message, fields = {}) {
  const line = JSON.stringify({ ts: new Date().toISOString(), level, message, ...clean(fields) });
  if (level === 'error') process.stderr.write(`${line}\n`);
  else process.stdout.write(`${line}\n`);
}

export const logger = {
  info: (message, fields) => write('info', message, fields),
  warn: (message, fields) => write('warn', message, fields),
  error: (message, fields) => write('error', message, fields),
};
