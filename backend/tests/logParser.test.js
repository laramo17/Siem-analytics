const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseLogs } = require('../services/logParser');

const SAMPLES = path.join(__dirname, '../../samples');
const iso = (event) => new Date(event.time).toISOString();

test('every event of every sample has a date, an address and a message', () => {
  for (const name of fs.readdirSync(SAMPLES)) {
    const events = parseLogs(fs.readFileSync(path.join(SAMPLES, name), 'utf8'));
    assert.ok(events.length > 0, name);
    for (const event of events) assert.ok(event.time && event.ip && event.message, `${name}: ${JSON.stringify(event)}`);
  }
});

test('CSV: columns in any order, quoted and unquoted commas', () => {
  const [quoted, unquoted] = parseLogs(
    'ip_address,message,level,timestamp\n' +
      '10.0.0.1,"a, b",ERROR,2025-09-18 00:00:01\n' +
      '10.0.0.2,SELECT user,email FROM users,INFO,2025-09-18 00:00:02'
  );
  assert.equal(quoted.message, 'a, b');
  assert.equal(quoted.level, 'ERROR');
  assert.equal(iso(quoted), '2025-09-18T00:00:01.000Z');
  assert.equal(unquoted.message, 'SELECT user,email FROM users');
  assert.equal(unquoted.ip, '10.0.0.2');
});

test('SSH log: address inside the message, repeated lines counted', () => {
  const [one, repeated] = parseLogs(
    'Dec 10 06:55:46 host sshd[24200]: Failed password for root from 203.0.113.7 port 22 ssh2\n' +
      'Dec 10 06:55:48 host sshd[24200]: message repeated 5 times: [ Failed password for root from 203.0.113.7 port 22 ssh2]'
  );
  assert.equal(one.ip, '203.0.113.7');
  assert.equal(one.repeat, 1);
  assert.equal(repeated.repeat, 5);
  assert.ok(one.time < Date.now() + 2 * 24 * 3600 * 1000, 'the date is not in the future');
});

test('Apache or Nginx log: time zone, status and user agent', () => {
  const [event] = parseLogs(
    '203.0.113.7 - - [17/May/2015:10:05:03 +0200] "GET /a HTTP/1.1" 500 12 "-" "sqlmap/1.7"'
  );
  assert.equal(iso(event), '2015-05-17T08:05:03.000Z');
  assert.equal(event.level, 'ERROR');
  assert.equal(event.message, 'GET /a HTTP/1.1 500 sqlmap/1.7');
});

test('empty and unreadable files do not fail', () => {
  assert.deepEqual(parseLogs(' \n'), []);
  const [event] = parseLogs('hello');
  assert.equal(event.time, null);
  assert.equal(event.message, 'hello');
});
