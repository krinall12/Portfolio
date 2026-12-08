const path = require('path');
const express = require('express');
const cors = require('cors');
const { DatabaseSync } = require('node:sqlite');

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const DB_PATH = process.env.PORTFOLIO_DB_PATH || path.join(__dirname, 'messages.db');
const DOCS_DIR = path.join(__dirname, 'docs');

const allowedOrigins = new Set([
  'https://krinall12.github.io',
  ...(process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
]);

app.use(
  cors({
    origin(origin, callback) {
      const localOrigin =
        origin && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
      callback(null, !origin || allowedOrigins.has(origin) || localOrigin);
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-Admin-Key'],
  })
);
app.use(express.json({ limit: '32kb' }));
app.use(express.urlencoded({ extended: true, limit: '32kb' }));

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
db.exec(`
  CREATE TABLE IF NOT EXISTS contacts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  )
`);

const columns = db.prepare('PRAGMA table_info(contacts)').all();
if (!columns.some((column) => column.name === 'created_at')) {
  db.exec('ALTER TABLE contacts ADD COLUMN created_at TEXT');
}

const insertContact = db.prepare(
  'INSERT INTO contacts (name, email, message, created_at) VALUES (?, ?, ?, ?)'
);
const countContacts = db.prepare('SELECT COUNT(*) AS total FROM contacts');
const listContacts = db.prepare(
  'SELECT id, name, email, message, created_at FROM contacts ORDER BY id DESC LIMIT 100'
);

const rateLimits = new Map();
const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 10;

function isRateLimited(ip) {
  const now = Date.now();
  const recentRequests = (rateLimits.get(ip) || []).filter(
    (timestamp) => now - timestamp < RATE_LIMIT_WINDOW_MS
  );
  if (recentRequests.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateLimits.set(ip, recentRequests);
    return true;
  }
  recentRequests.push(now);
  rateLimits.set(ip, recentRequests);
  return false;
}

app.use(express.static(DOCS_DIR));

app.get('/api/health', (req, res) => {
  const { total } = countContacts.get();
  res.json({
    status: 'ok',
    database: 'sqlite',
    messagesCount: Number(total),
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/messages', (req, res) => {
  const adminKey = process.env.ADMIN_KEY;
  if (!adminKey || req.get('X-Admin-Key') !== adminKey) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const messages = listContacts.all();
  return res.json({ count: messages.length, messages });
});

app.post('/api', (req, res) => {
  if (isRateLimited(req.ip || req.socket.remoteAddress || 'unknown')) {
    return res.status(429).json({
      error: 'Too many messages sent recently. Please wait a few minutes and try again.',
    });
  }

  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';

  if (!name || !email || !message) {
    return res.status(400).json({ error: 'All fields are required.' });
  }
  if (name.length < 2 || name.length > 100) {
    return res.status(400).json({ error: 'Name must be between 2 and 100 characters.' });
  }
  if (email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }
  if (message.length < 5 || message.length > 3000) {
    return res.status(400).json({ error: 'Message must be between 5 and 3000 characters.' });
  }

  try {
    const createdAt = new Date().toISOString();
    const result = insertContact.run(name, email, message, createdAt);
    return res.status(201).json({
      success: true,
      id: Number(result.lastInsertRowid),
      message: 'Message saved successfully.',
    });
  } catch (error) {
    console.error('Failed to save contact message:', error);
    return res.status(500).json({ error: 'Unable to save your message. Please try again.' });
  }
});

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body must contain valid JSON.' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body is too large.' });
  }
  console.error('Unhandled request error:', err);
  return res.status(500).json({ error: 'An unexpected server error occurred.' });
});

app.use((req, res) => {
  if (req.method === 'GET' && !req.path.startsWith('/api')) {
    return res.sendFile(path.join(DOCS_DIR, 'index.html'));
  }
  return res.status(404).json({ error: 'Endpoint not found.' });
});

const server = app.listen(PORT, () => {
  console.log(`Portfolio server running at http://localhost:${PORT} (SQLite: ${DB_PATH})`);
});

function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
