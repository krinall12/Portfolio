const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const { test } = require('node:test');

async function findAvailablePort() {
  const listener = net.createServer();
  await new Promise((resolve, reject) => {
    listener.once('error', reject);
    listener.listen(0, '127.0.0.1', resolve);
  });
  const { port } = listener.address();
  await new Promise((resolve, reject) => {
    listener.close((error) => (error ? reject(error) : resolve()));
  });
  return port;
}

async function waitForServer(child, url) {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    if (child.exitCode !== null) {
      throw new Error(`Backend exited early with code ${child.exitCode}`);
    }
    try {
      const response = await fetch(url);
      if (response.ok) return response;
    } catch (_) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
  throw new Error('Backend did not become ready in time');
}

test('contact API validates and persists messages in SQLite', { timeout: 15000 }, async (t) => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-sqlite-test-'));
  const dbPath = path.join(tempDir, 'messages.db');
  const port = await findAvailablePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, ['server.js'], {
    cwd: path.join(__dirname, '..'),
    env: {
      ...process.env,
      PORT: String(port),
      PORTFOLIO_DB_PATH: dbPath,
      ADMIN_KEY: 'test-admin-key',
    },
    stdio: 'ignore',
  });

  t.after(async () => {
    if (child.exitCode === null) {
      child.kill('SIGTERM');
      await new Promise((resolve) => {
        const timeout = setTimeout(resolve, 2000);
        child.once('exit', () => {
          clearTimeout(timeout);
          resolve();
        });
      });
    }
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  const healthResponse = await waitForServer(child, `${baseUrl}/api/health`);
  const initialHealth = await healthResponse.json();
  assert.equal(initialHealth.database, 'sqlite');
  assert.equal(initialHealth.messagesCount, 0);

  const homepage = await fetch(baseUrl);
  const homepageHtml = await homepage.text();
  assert.match(homepageHtml, /Krinal Khakharia \| Portfolio/);
  assert.doesNotMatch(homepageHtml, /profile pic/i);
  assert.match(homepageHtml, /Hand-Drawn Artifact/);
  assert.match(homepageHtml, /acrobat\.adobe\.com\/gsuiteintegration/);
  assert.equal((homepageHtml.match(/<article class="project/g) || []).length, 7);

  const invalidResponse = await fetch(`${baseUrl}/api`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'K', email: 'not-an-email', message: 'x' }),
  });
  assert.equal(invalidResponse.status, 400);

  const message = "Hello'); DROP TABLE contacts; --";
  const submitResponse = await fetch(`${baseUrl}/api`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://krinall12.github.io',
    },
    body: JSON.stringify({ name: 'Test User', email: 'test@example.com', message }),
  });
  assert.equal(submitResponse.status, 201);
  assert.equal(
    submitResponse.headers.get('access-control-allow-origin'),
    'https://krinall12.github.io'
  );
  assert.equal((await submitResponse.json()).success, true);

  const messagesResponse = await fetch(`${baseUrl}/api/messages`, {
    headers: { 'X-Admin-Key': 'test-admin-key' },
  });
  assert.equal(messagesResponse.status, 200);
  const saved = await messagesResponse.json();
  assert.equal(saved.count, 1);
  assert.equal(saved.messages[0].message, message);
});
