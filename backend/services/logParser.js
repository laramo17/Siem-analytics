// Turns raw log text into events: { time, level, ip, message, repeat }.
// `time` is in milliseconds, or null when the line has no readable date.
const { isIP } = require('node:net');
const { parse } = require('csv-parse/sync');

const LEVEL = /^(debug|info|notice|warn|warning|error|critical|fatal)$/i;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/;
const DAY = 24 * 60 * 60 * 1000;

// Accepted names for each CSV column
const COLUMNS = {
  time: ['timestamp', 'time', 'date', 'datetime'],
  level: ['level', 'severity'],
  ip: ['ip_address', 'ip', 'source_ip', 'src_ip', 'client_ip'],
  message: ['message', 'msg', 'event', 'description'],
};

const columnOf = (name) =>
  Object.keys(COLUMNS).find((column) => COLUMNS[column].includes(name.trim().toLowerCase())) || '';

// A date without a time zone is read as UTC, so it is displayed exactly as written in the log
function toTime(text) {
  const date = ISO_DATE.test(text) ? text.replace(' ', 'T').replace(',', '.') : text;
  const time = Date.parse(/(Z|[+-]\d{2}:?\d{2})$/i.test(date) ? date : `${date}Z`);
  return Number.isNaN(time) ? null : time;
}

function findIp(text) {
  const candidates = text.split(/[^0-9a-f.:]+/i).map((part) => part.replace(/^[.:]+|[.:]+$/g, ''));
  return candidates.find((part) => isIP(part)) || null;
}

const createEvent = (event) => ({ time: null, level: 'INFO', ip: null, repeat: 1, ...event });

// --- CSV ---------------------------------------------------------------

const isHeader = (cells) => cells.filter(columnOf).length >= 2;

// Without a header, each column is recognised by its content. The message is the last remaining one.
function guessHeader(cells) {
  const header = cells.map((cell) => {
    if (ISO_DATE.test(cell)) return 'time';
    if (LEVEL.test(cell)) return 'level';
    return isIP(cell) ? 'ip' : '';
  });
  header[header.lastIndexOf('')] = 'message';
  return header;
}

function toCsvEvent(header, row) {
  // A message with unquoted commas is spread over several cells: put it back together
  const extra = Math.max(0, row.length - header.length);
  const at = Math.max(0, header.indexOf('message'));
  const cells = [...row.slice(0, at), row.slice(at, at + extra + 1).join(','), ...row.slice(at + extra + 1)];
  const cell = (column) => cells[header.indexOf(column)] || '';

  const message = cell('message') || row.join(',');
  return createEvent({
    time: toTime(cell('time')),
    level: cell('level').toUpperCase() || 'INFO',
    ip: isIP(cell('ip')) ? cell('ip') : findIp(message),
    message,
  });
}

function parseCsv(text) {
  let rows;
  try {
    rows = parse(text, { relax_column_count: true, relax_quotes: true, skip_empty_lines: true, trim: true });
  } catch {
    rows = text.split('\n').filter(Boolean).map((line) => line.split(',').map((cell) => cell.trim()));
  }

  let header = guessHeader(rows[0]);
  const events = [];
  for (const row of rows) {
    // Files put end to end have one header per part
    if (isHeader(row)) header = row.map(columnOf);
    else events.push(toCsvEvent(header, row));
  }
  return events;
}

// --- Lines ---------------------------------------------------------------

// Apache and Nginx: 203.0.113.7 - - [17/May/2015:10:05:03 +0000] "GET / HTTP/1.1" 200 512 "referer" "user agent"
function parseAccessLog(line) {
  const match = line.match(/^(\S+) \S+ \S+ \[(\d+)\/(\w+)\/(\d+):(\S+) ([+-]\d{4})\] "(.*?)" (\d{3}) (.*)$/);
  if (!match) return null;
  const [, ip, day, month, year, clock, zone, request, status, rest] = match;
  const userAgent = rest.match(/"([^"]*)"$/)?.[1] || '';
  return createEvent({
    time: toTime(`${day} ${month} ${year} ${clock} ${zone}`),
    level: status >= 500 ? 'ERROR' : 'INFO',
    ip,
    message: `${request} ${status} ${userAgent}`.trim(),
  });
}

// Syslog, used by sshd: Dec 10 06:55:46 host sshd[24200]: Failed password for root from 203.0.113.7 port 22 ssh2
function parseSyslog(line) {
  const match = line.match(/^(\w{3} +\d+ [\d:]{8}|\d{4}-\d{2}-\d{2}T\S+) \S+ [^\s:[]+(?:\[\d+\])?: (.*)$/);
  if (!match) return null;
  const [, date, message] = match;
  return createEvent({
    time: ISO_DATE.test(date) ? toTime(date) : toTimeWithoutYear(date),
    ip: findIp(message),
    message,
    repeat: Number(message.match(/^message repeated (\d{1,6}) times/)?.[1] || 1),
  });
}

// Syslog dates have no year: take the most recent one that is not in the future
function toTimeWithoutYear(date) {
  const year = new Date().getUTCFullYear();
  const time = toTime(`${date} ${year}`);
  return time > Date.now() + DAY ? toTime(`${date} ${year - 1}`) : time;
}

// Plain text: 2025-09-26T12:00:00Z ERROR 203.0.113.7 Failed login
function parsePlainText(line) {
  const date = line.match(/^\[?(\d{4}-\d{2}-\d{2}[T ][\d:.,]+(?:Z|[+-]\d{2}:?\d{2})?)\]?\s*/i);
  const rest = date ? line.slice(date[0].length) : line;
  const level = rest.match(/^\[?(\w+)\]?\s+/);
  const hasLevel = level && LEVEL.test(level[1]);
  const text = hasLevel ? rest.slice(level[0].length) : rest;
  const ip = findIp(text);
  return createEvent({
    time: date ? toTime(date[1]) : null,
    level: hasLevel ? level[1].toUpperCase() : 'INFO',
    ip,
    message: ip && text.startsWith(`${ip} `) ? text.slice(ip.length).trim() : text,
  });
}

function parseLogs(rawText) {
  const text = rawText.replace(/^\uFEFF/, '').trim();
  if (!text) return [];

  const firstCells = text.split('\n', 1)[0].split(',').map((cell) => cell.trim().replace(/^"|"$/g, ''));
  if (isHeader(firstCells) || firstCells.some((cell) => LEVEL.test(cell))) return parseCsv(text);

  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => parseAccessLog(line) || parseSyslog(line) || parsePlainText(line));
}

module.exports = { parseLogs };
