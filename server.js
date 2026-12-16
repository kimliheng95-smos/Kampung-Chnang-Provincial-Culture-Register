import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getTelegramCredentials, sendTestToTelegram } from './functions/_shared/telegram.js';
import { hasNeonConfigured } from './functions/_shared/neon.js';
import { handleStaffSubmission } from './functions/_shared/submit.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = __dirname;
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const MAX_BODY_BYTES = 8 * 1024 * 1024; // 8 MB

function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  content.split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) return;
    const key = trimmed.slice(0, eqIndex).trim();
    let value = trimmed.slice(eqIndex + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  });
}

function getRuntimeEnv() {
  if (!process.env.TELEGRAM_BOT_TOKEN || !process.env.TELEGRAM_CHAT_ID || !process.env.DATABASE_URL) {
    loadEnvFile(path.join(ROOT_DIR, '.env'));
    loadEnvFile(path.join(ROOT_DIR, '.dev.vars'));
  }
  return process.env;
}

getRuntimeEnv();

const PORT = Number(process.env.PORT || 3000);
const STATIC_FILES = new Map([
  ['/', { file: 'index.html', type: 'text/html; charset=utf-8' }],
  ['/index.html', { file: 'index.html', type: 'text/html; charset=utf-8' }],
  ['/css/styles.css', { file: 'css/styles.css', type: 'text/css; charset=utf-8' }],
  ['/js/app.js', { file: 'js/app.js', type: 'application/javascript; charset=utf-8' }],
  ['/img/logo.png', { file: 'img/logo.png', type: 'image/png' }]
]);

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error('ទំហំទិន្នន័យធំពេក (លើស 8MB)។'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(text ? JSON.parse(text) : {});
      } catch {
        reject(new Error('ទម្រង់ JSON មិនត្រឹមត្រូវទេ។'));
      }
    });
    req.on('error', (err) => reject(err));
  });
}

export const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (req.method === 'GET' && STATIC_FILES.has(urlPath)) {
    const entry = STATIC_FILES.get(urlPath);
    const fullPath = path.join(PUBLIC_DIR, entry.file);
    fs.readFile(fullPath, (err, data) => {
      if (err) {
        sendJson(res, 500, { ok: false, error: 'Cannot read static file' });
        return;
      }
      res.writeHead(200, { 'Content-Type': entry.type });
      res.end(data);
    });
    return;
  }

  const env = getRuntimeEnv();

  if (req.method === 'GET' && urlPath === '/api/telegram-status') {
    const { botToken, chatId } = getTelegramCredentials(env);
    sendJson(res, 200, {
      ok: true,
      configured: Boolean(botToken && chatId),
      neonConfigured: hasNeonConfigured(env)
    });
    return;
  }

  if (req.method === 'POST' && urlPath === '/api/test-telegram') {
    const result = await sendTestToTelegram(env);
    sendJson(res, result.status, result.body);
    return;
  }

  if (req.method === 'POST' && urlPath === '/api/submit-staff') {
    try {
      const body = await readJsonBody(req);
      const result = await handleStaffSubmission({ body, env });
      sendJson(res, result.status, result.body);
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message });
    }
    return;
  }

  sendJson(res, 404, { ok: false, error: 'Not found' });
});

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isDirectRun) {
  server.listen(PORT, () => {
    const env = getRuntimeEnv();
    const { botToken, chatId } = getTelegramCredentials(env);
    const tgState = botToken && chatId ? 'Telegram OK' : 'Telegram missing';
    const dbState = hasNeonConfigured(env) ? 'Neon OK' : 'Neon optional/not set';
    console.log(`Server listening on http://localhost:${PORT} [${tgState}, ${dbState}]`);
  });
}
