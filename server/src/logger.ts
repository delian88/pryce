import type { NextFunction, Request, Response } from 'express';

// Minimal leveled logger. Set LOG_LEVEL to debug | info | warn | error (default: info).

type Level = 'debug' | 'info' | 'warn' | 'error';
const LEVELS: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 };

function configuredLevel(): Level {
  const raw = (process.env.LOG_LEVEL || '').trim().toLowerCase();
  return raw in LEVELS ? (raw as Level) : 'info';
}

const threshold = LEVELS[configuredLevel()];

function write(level: Level, scope: string, message: string, meta?: unknown): void {
  if (LEVELS[level] < threshold) return;
  const line = `${new Date().toISOString()} ${level.toUpperCase().padEnd(5)} [${scope}] ${message}`;
  const out = level === 'error' ? console.error : level === 'warn' ? console.warn : console.log;
  if (meta === undefined) out(line);
  else out(line, meta);
}

export interface Logger {
  debug(message: string, meta?: unknown): void;
  info(message: string, meta?: unknown): void;
  warn(message: string, meta?: unknown): void;
  error(message: string, meta?: unknown): void;
}

export function createLogger(scope: string): Logger {
  return {
    debug: (m, meta) => write('debug', scope, m, meta),
    info: (m, meta) => write('info', scope, m, meta),
    warn: (m, meta) => write('warn', scope, m, meta),
    error: (m, meta) => write('error', scope, m, meta)
  };
}

export function isDebugEnabled(): boolean {
  return threshold <= LEVELS.debug;
}

export function logLevelName(): Level {
  return configuredLevel();
}

/** Mask the middle of an email for logs: admin@gopryce.com -> ad***@gopryce.com */
export function maskEmail(email: string | undefined | null): string {
  if (!email) return '(none)';
  const [user, domain] = email.split('@');
  if (!domain) return '***';
  return `${user.slice(0, 2)}***@${domain}`;
}

/** Summarise a pg / network error into the fields that matter for diagnosis. */
export function describeError(err: unknown): Record<string, unknown> {
  if (!(err instanceof Error)) return { message: String(err) };
  const e = err as Error & Record<string, unknown>;
  const out: Record<string, unknown> = { name: e.name, message: e.message };
  for (const key of ['code', 'errno', 'syscall', 'address', 'port', 'hostname', 'severity', 'detail', 'hint', 'table', 'constraint']) {
    if (e[key] !== undefined) out[key] = e[key];
  }
  // AggregateError (e.g. multiple addresses tried)
  if (Array.isArray((e as { errors?: unknown[] }).errors)) {
    out.errors = (e as unknown as { errors: unknown[] }).errors.map(describeError);
  }
  return out;
}

const httpLog = createLogger('HTTP');
const STATIC_ASSET = /\.(js|css|map|png|jpe?g|gif|svg|ico|webp|woff2?|ttf|txt|xml|webmanifest|json)$/i;

/**
 * Access log: one line per request once the response finishes.
 * API and page requests log at info; static assets only at debug.
 * Never logs bodies, query strings or Authorization headers.
 */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    const pathOnly = req.originalUrl.split('?')[0];
    const ip = (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0].trim() || req.socket.remoteAddress || '-';
    const line = `${req.method} ${pathOnly} ${res.statusCode} ${ms.toFixed(1)}ms ip=${ip} len=${res.getHeader('content-length') ?? '-'}`;
    const isAsset = !pathOnly.startsWith('/api') && STATIC_ASSET.test(pathOnly);
    if (res.statusCode >= 500) httpLog.error(line);
    else if (isAsset) httpLog.debug(line);
    else if (res.statusCode >= 400) httpLog.warn(line);
    else httpLog.info(line);
  });
  next();
}
