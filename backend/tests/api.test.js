// Needs a MySQL server (DB_HOST, DB_PORT, DB_USER, DB_PASSWORD). Uses its own `siem_test` database.
require('dotenv').config({ quiet: true });
process.env.DB_NAME = 'siem_test';
process.env.JWT_SECRET = 'secret-used-by-the-tests-only-32-characters';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mysql = require('mysql2/promise');
const app = require('../app');
const sequelize = require('../config/sequelize');

let server;
let alice;
let bob;

async function call(method, url, { token, body, file } = {}) {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  let content;
  if (file) {
    content = new FormData();
    content.append('file', new Blob([file.content]), file.name);
  } else if (body) {
    headers['Content-Type'] = 'application/json';
    content = JSON.stringify(body);
  }
  const res = await fetch(`http://127.0.0.1:${server.address().port}/api${url}`, { method, headers, body: content });
  return { status: res.status, data: res.status === 204 ? null : await res.json() };
}
const signup = (email, password = 'password-1') => call('POST', '/auth/signup', { body: { email, password } });
const login = (email, password) => call('POST', '/auth/login', { body: { email, password } });

before(async () => {
  const { DB_HOST, DB_PORT, DB_USER = 'root', DB_PASSWORD } = process.env;
  const connection = await mysql.createConnection({ host: DB_HOST, port: DB_PORT, user: DB_USER, password: DB_PASSWORD });
  await connection.query('CREATE DATABASE IF NOT EXISTS siem_test');
  await connection.end();
  await sequelize.sync({ force: true });
  await new Promise((resolve) => (server = app.listen(0, '127.0.0.1', resolve)));
  alice = (await signup('alice@example.com')).data.token;
  bob = (await signup('bob@example.com')).data.token;
});

after(async () => {
  server?.close();
  await sequelize.close();
});

test('signup refuses a bad email, a short password and a known email', async () => {
  assert.equal((await signup('alice')).status, 400);
  assert.equal((await signup('carol@example.com', 'short')).status, 400);
  assert.equal((await signup('alice@example.com')).status, 409);
});

test('every log route needs a login', async () => {
  for (const [method, url] of [['GET', '/logs'], ['GET', '/logs/1'], ['DELETE', '/logs/1'], ['POST', '/upload'], ['GET', '/auth/me']]) {
    assert.equal((await call(method, url)).status, 401, url);
    assert.equal((await call(method, url, { token: 'wrong' })).status, 401, url);
  }
});

test('upload, list, analyze and delete a file', async () => {
  const content = Array.from({ length: 6 }, (_, i) => `2026-01-01T00:00:0${i}Z ERROR 203.0.113.7 Failed login`).join('\n');
  const upload = await call('POST', '/upload', { token: alice, file: { name: 'journal-été.log', content } });
  assert.equal(upload.status, 201);
  assert.equal(upload.data.file.filename, 'journal-été.log');
  assert.equal(upload.data.file.fileData, undefined);
  const url = `/logs/${upload.data.file.id}`;

  assert.equal((await call('GET', '/logs', { token: alice })).data.files.length, 1);
  const { data } = await call('GET', url, { token: alice });
  assert.equal(data.summary.critical, 1);
  assert.equal(data.alerts[0].title, 'Brute force');

  // Another account cannot see or delete it
  assert.deepEqual((await call('GET', '/logs', { token: bob })).data.files, []);
  assert.equal((await call('GET', url, { token: bob })).status, 404);
  assert.equal((await call('DELETE', url, { token: bob })).status, 404);

  assert.equal((await call('DELETE', url, { token: alice })).status, 204);
  assert.equal((await call('GET', url, { token: alice })).status, 404);
});

test('UTF-16 files written by Windows are read', async () => {
  const content = Buffer.from('\uFEFF2026-01-01T00:00:00Z ERROR 203.0.113.7 DROP TABLE users', 'utf16le');
  const { data } = await call('POST', '/upload', { token: alice, file: { name: 'windows.log', content } });
  assert.equal((await call('GET', `/logs/${data.file.id}`, { token: alice })).data.alerts[0].title, 'SQL injection');
});

test('binary and oversized files are refused', async () => {
  const send = (content) => call('POST', '/upload', { token: alice, file: { name: 'a.log', content } });
  assert.equal((await send(Buffer.from([1, 0, 2]))).status, 415);
  assert.equal((await send(Buffer.alloc(10 * 1024 * 1024 + 1, 'a'))).status, 413);
  assert.equal((await call('POST', '/upload', { token: alice })).status, 400);
});

test('an invalid request does not show internal details', async () => {
  const res = await fetch(`http://127.0.0.1:${server.address().port}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{bad',
  });
  assert.equal(res.status, 400);
  assert.deepEqual(await res.json(), { error: 'Invalid request' });
});

test('changing the password needs the current one', async () => {
  const change = (currentPassword) =>
    call('PUT', '/auth/me', { token: bob, body: { currentPassword, password: 'password-2' } });
  assert.equal((await change('wrong')).status, 403);
  assert.equal((await change('password-1')).status, 200);
  assert.equal((await login('bob@example.com', 'password-2')).status, 200);
});

test('restarting does not add indexes to the users table', async () => {
  const count = async () => (await sequelize.query('SHOW INDEX FROM users'))[0].length;
  const initial = await count();
  await sequelize.sync();
  await sequelize.sync();
  assert.equal(await count(), initial);
});

// Last test: it blocks this address
test('login is blocked after too many failures', async () => {
  let status;
  for (let i = 0; i < 11; i++) ({ status } = await login('alice@example.com', 'wrong'));
  assert.equal(status, 429);
  assert.equal((await login('alice@example.com', 'password-1')).status, 429);
});
