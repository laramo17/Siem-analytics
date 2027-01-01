// Applies the detection rules to a log file
const { parseLogs } = require('./logParser');
const { ATTACKS, REPORTS, THRESHOLDS, BRUTE_FORCE, INTRUSION, isHttpRequest, isFailedLogin, isLogin, isError } = require('./rules');

const LEVELS = ['critical', 'warning', 'info'];
const MAX_MESSAGE = 2000; // characters searched in each message
const MAX_POINTS = 60; // on the timeline
const MAX_ALERTS = 500;
const MAX_IPS = 100;

const ALL_SIGNATURES = [...ATTACKS, ...REPORTS];

// Attackers hide their payload: "%27%20UNION/**/SELECT" becomes "' UNION SELECT"
function reveal(message) {
  const decode = (text) => text.replace(/%([0-9a-f]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
  return decode(decode(message.slice(0, MAX_MESSAGE)))
    .replace(/\/\*!\d*/g, ' ') // MySQL runs the content of /*!50000 ... */
    .replace(/(\/\*[^*]*)?\*\//g, ' ')
    .replace(/[\s+]+/g, ' ');
}

function findSignature(event) {
  const message = reveal(event.message);
  const signatures = isHttpRequest(event) ? ATTACKS : ALL_SIGNATURES;
  return signatures.find(({ patterns, except }) => patterns.some((p) => p.test(message)) && !except?.test(message));
}

// Events that belong to a burst: at least `count` of them within `period`. Events are sorted by time.
function findBursts(events, { count, period }) {
  const found = [];
  let first = 0; // start of the current period
  let next = 0; // first event not yet added to `found`
  let total = 0;
  events.forEach((event, i) => {
    total += event.repeat;
    while (event.time - events[first].time > period) total -= events[first++].repeat;
    if (total < count) return;
    found.push(...events.slice(Math.max(first, next), i + 1));
    next = i + 1;
  });
  return found;
}

// Logins that succeed when `count` failures came from the same address within `period`
function findIntrusions(events, { count, period }) {
  const attempts = events.filter((event) => isFailedLogin(event) || isLogin(event));
  const failuresOf = (event) => (isFailedLogin(event) ? event.repeat : 0);
  let first = 0;
  let failures = 0;
  return attempts.filter((event) => {
    failures += failuresOf(event);
    while (event.time - attempts[first].time > period) failures -= failuresOf(attempts[first++]);
    return failures >= count && !isFailedLogin(event);
  });
}

const sumEvents = (events) => events.reduce((total, event) => total + event.repeat, 0);

// Number of events over time, with a step that keeps the chart readable
function buildTimeline(events, flagged) {
  if (events.length === 0) return [];
  const start = events[0].time;
  const duration = events.at(-1).time - start;
  const steps = [1, 10, 60, 600, 3600, 6 * 3600, 24 * 3600, 7 * 24 * 3600, 30 * 24 * 3600].map((s) => s * 1000);
  const step = steps.find((s) => duration / s < MAX_POINTS) || Math.ceil(duration / MAX_POINTS);

  const origin = Math.floor(start / step) * step;
  const points = [];
  for (const event of events) {
    const index = Math.floor((event.time - origin) / step);
    while (points.length <= index) {
      points.push({ time: new Date(origin + points.length * step).toISOString(), events: 0, suspicious: 0 });
    }
    points[index].events += event.repeat;
    if (flagged.has(event)) points[index].suspicious += event.repeat;
  }
  return points;
}

// One alert per rule and per address, the most serious first
function findAlerts(events, dated) {
  const alerts = new Map();
  const flagged = new Set();
  const report = ({ title, level }, event) => {
    const key = `${title}|${event.ip}`;
    if (!alerts.has(key)) {
      alerts.set(key, { title, level, ip: event.ip, count: 0, firstSeen: null, lastSeen: null, example: event.message.slice(0, 300) });
    }
    const alert = alerts.get(key);
    alert.count += event.repeat;
    if (event.time !== null) {
      const time = new Date(event.time).toISOString();
      if (!alert.firstSeen || time < alert.firstSeen) alert.firstSeen = time;
      if (!alert.lastSeen || time > alert.lastSeen) alert.lastSeen = time;
    }
    flagged.add(event);
  };

  for (const event of events) {
    const signature = findSignature(event);
    if (signature) report(signature, event);
  }
  for (const [ip, group] of Map.groupBy(dated, (event) => event.ip)) {
    if (!ip) continue;
    for (const rule of THRESHOLDS) {
      findBursts(group.filter(rule.test), rule).forEach((event) => report(rule, event));
    }
    findIntrusions(group, BRUTE_FORCE).forEach((event) => report(INTRUSION, event));
  }

  const sorted = [...alerts.values()].sort(
    (a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level) || b.count - a.count
  );
  return { alerts: sorted, flagged };
}

function countByIp(events, { alerts, flagged }) {
  const alertsByIp = Map.groupBy(alerts, (alert) => alert.ip);
  return [...Map.groupBy(events.filter((event) => event.ip), (event) => event.ip)]
    .map(([ip, group]) => ({
      ip,
      events: sumEvents(group),
      suspicious: sumEvents(group.filter((event) => flagged.has(event))),
      failedLogins: sumEvents(group.filter(isFailedLogin)),
      errors: sumEvents(group.filter(isError)),
      alerts: alertsByIp.get(ip)?.length || 0,
    }))
    .sort((a, b) => b.alerts - a.alerts || b.events - a.events);
}

function analyzeLogs(text) {
  const events = parseLogs(text);
  const dated = events.filter((event) => event.time !== null).sort((a, b) => a.time - b.time);
  const { alerts, flagged } = findAlerts(events, dated);
  const ipStats = countByIp(events, { alerts, flagged });

  const countLevel = (level) => alerts.filter((alert) => alert.level === level).length;
  return {
    summary: {
      events: sumEvents(events),
      undated: events.length - dated.length,
      ips: ipStats.length,
      critical: countLevel('critical'),
      warning: countLevel('warning'),
      info: countLevel('info'),
    },
    alerts: alerts.slice(0, MAX_ALERTS),
    timeline: buildTimeline(dated, flagged),
    ipStats: ipStats.slice(0, MAX_IPS),
  };
}

module.exports = { analyzeLogs };
