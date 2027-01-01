const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { analyzeLogs } = require('../services/logAnalyzer');

const sample = (name) => analyzeLogs(fs.readFileSync(path.join(__dirname, '../../samples', name), 'utf8'));
const titles = (text) => analyzeLogs(text).alerts.map((alert) => alert.title);
// One line per message, one second apart
const log = (messages, step = 1000, ip = '203.0.113.7') =>
  messages.map((m, i) => `${new Date(Date.UTC(2026, 0, 1) + i * step).toISOString()} INFO ${ip} ${m}`).join('\n');

test('samples: number of alerts per level', () => {
  const expected = {
    'log1.txt': [2, 6, 0],
    'log10.txt': [2, 0, 0],
    'log11.txt': [2, 2, 0],
    'log2.txt': [1, 3, 0],
    'log3.txt': [0, 0, 0],
    'log4.txt': [0, 0, 0],
    'log5.txt': [0, 0, 0],
    'log_example.txt': [3, 0, 0],
    'test2-log.txt': [2, 0, 0],
    'test_log.txt': [3, 1, 0],
    'app_errors.csv': [0, 0, 1],
    'auth_failures.csv': [1, 1, 0],
    'malware_signatures.csv': [7, 2, 0],
    'traffic_heavy.csv': [3, 4, 0],
    'web_attacks.csv': [4, 3, 0],
  };
  for (const [name, counts] of Object.entries(expected)) {
    const { critical, warning, info } = sample(name).summary;
    assert.deepEqual([critical, warning, info], counts, name);
  }
});

test('brute force: 5 failures in 10 minutes', () => {
  const failures = (count, step) => log(Array(count).fill('Failed login'), step);
  assert.deepEqual(titles(failures(5, 60_000)), ['Brute force']);
  assert.deepEqual(titles(failures(4, 60_000)), []);
  assert.deepEqual(titles(failures(20, 200_000)), [], 'slow mistakes are normal');
  const [alert] = analyzeLogs(failures(7, 60_000)).alerts;
  assert.equal(alert.count, 7);
  assert.equal(alert.firstSeen, '2026-01-01T00:00:00.000Z');
  assert.equal(alert.lastSeen, '2026-01-01T00:06:00.000Z');
});

test('a login that succeeds after a brute force is critical', () => {
  const failures = Array(5).fill('Failed password for root from 203.0.113.7 port 22 ssh2');
  const accepted = 'Accepted password for root from 203.0.113.7 port 22 ssh2';
  assert.ok(titles(log([...failures, accepted])).includes('Login after a brute force'));
  assert.deepEqual(titles(log([failures[0], accepted])), []);
});

test('hidden payloads are found', () => {
  const attacks = {
    "GET /p?id=1%27%20UNION%20SELECT%20password": 'SQL injection',
    "GET /p?id=1'/**/UNION/**/SELECT+1": 'SQL injection',
    "GET /p?id=1'/*!50000UNION*/+SELECT+1": 'SQL injection',
    "GET /p?id=%2527%2520OR%25201%253D1": 'SQL injection',
    'GET /p?q=%3Cscript%3Ealert(1)%3C/script%3E': 'Cross-site scripting',
    'GET /p?f=..%2f..%2f..%2fetc%2fpasswd': 'Path traversal',
    'GET / HTTP/1.1 200 sqlmap/1.7.2': 'Vulnerability scanner',
    'GET /wp-login.php HTTP/1.1 404 -': 'Admin page probe',
  };
  for (const [message, title] of Object.entries(attacks)) assert.deepEqual(titles(log([message])), [title], message);
});

test('ordinary lines raise nothing', () => {
  const lines = [
    'GET /blog/brute-force-explained.html HTTP/1.1 200 Mozilla/5.0',
    'GET /wp-login.php HTTP/1.1 200 Mozilla/5.0',
    'Malware scan completed',
    'Post-remediation scan clear no trojan artifacts found',
    'New malware signature released update applied',
    'Inserted data into database',
    "Invalid value 'foo' or bar=1",
  ];
  for (const line of lines) assert.deepEqual(titles(log([line])), [], line);
});

test('request flood: pages are counted, images are not', () => {
  const visit = (file) => log(Array.from({ length: 60 }, (_, i) => `GET /${i}${file} HTTP/1.1 200`), 500);
  assert.deepEqual(titles(visit('.html')), ['Request flood']);
  assert.deepEqual(titles(visit('.png')), []);
});

test('timeline: no event is lost and gaps are filled', () => {
  const { timeline, summary } = sample('log_example.txt');
  assert.equal(timeline.reduce((sum, point) => sum + point.events, 0), summary.events);
  const gaps = timeline.slice(1).map((point, i) => Date.parse(point.time) - Date.parse(timeline[i].time));
  assert.equal(new Set(gaps).size, 1);
});

test('an empty file gives an empty report', () => {
  const { summary, alerts, timeline } = analyzeLogs('');
  assert.equal(summary.events, 0);
  assert.deepEqual([alerts, timeline], [[], []]);
});
