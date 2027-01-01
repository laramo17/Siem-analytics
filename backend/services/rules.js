// Detection rules. Each alert groups every matching event from one IP address.

const MINUTE = 60 * 1000;

const isHttpRequest = ({ message }) => /^(GET|HEAD|POST|PUT|PATCH|DELETE|OPTIONS) \S/.test(message);
const isNotFound = ({ message }) => /^[A-Z]+ \S+ (HTTP\/\S+ )?404\b/.test(message);
// One visit loads dozens of images and scripts: only pages are counted
const isPage = (event) =>
  isHttpRequest(event) && !/^[A-Z]+ [^ ?]+\.(css|js|map|png|jpe?g|gif|svg|webp|ico|woff2?|ttf|eot)\b/i.test(event.message);
const isError = ({ level }) => /^(error|critical|fatal)$/i.test(level);
const isFailedLogin = ({ message }) =>
  /\bfailed (log-?in|password|none)\b|\bauthentication failed\b/i.test(message) ||
  /^POST \S*(login|signin|auth)\S* (HTTP\/\S+ )?401\b/i.test(message);
const isLogin = ({ message }) =>
  /^accepted (password|publickey)\b|\b(logged in successfully|successful login|login successful)\b/i.test(message);

// Traces left by the attack itself. One event is enough, and the first rule that matches wins.
const ATTACKS = [
  {
    title: 'SQL injection',
    level: 'critical',
    patterns: [
      /\bunion (all )?select\b/i,
      /\bdrop table\b/i,
      /; ?(insert into|delete from)\b/i,
      /^(get|post|put|patch|delete) .*\b(insert into|delete from|select .{1,200} from)\b/i,
      /['"] ?(or|and) ['"]?(\w+)['"]? ?= ?['"]?\2\b/i, // ' OR '1'='1
      /\binformation_schema\b|\bsleep\(\d/i,
    ],
  },
  {
    title: 'Cross-site scripting',
    level: 'critical',
    patterns: [/<script\b/i, /[\s"'/]on(error|load) ?=/i, /\bjavascript:/i],
  },
  {
    title: 'Path traversal',
    level: 'critical',
    patterns: [/(\.\.[\\/]){2}/, /\/etc\/passwd\b/i],
  },
  {
    title: 'Vulnerability scanner',
    level: 'warning',
    patterns: [/\b(sqlmap|nikto|masscan|zgrab|gobuster|dirbuster|wpscan)[/ -]v?\d/i, /\bnmap scripting engine\b/i],
  },
  {
    // The page does not exist: the visitor is looking for a tool with known weaknesses
    title: 'Admin page probe',
    level: 'info',
    patterns: [/^[A-Z]+ \S*\/(wp-login\.php|wp-admin|administrator|admin\.php|phpmyadmin|fckeditor|\.env|\.git)\b.* 404\b/i],
  },
];

// Attacks already reported by an application or an antivirus.
// Not searched in HTTP requests, where a page can be called /brute-force.html
const REPORTS = [
  {
    title: 'SQL injection',
    level: 'critical',
    patterns: [/\binjection (attempt|attack|pattern|payload|vector)/i],
  },
  {
    title: 'Malware',
    level: 'critical',
    patterns: [/\b(malware|virus|trojan|ransomware)\b/i, /\binfected files\b/i],
    except: /\bno (malware|virus|trojan|threat)|\bscan (completed|finished|clear|clean)|\bsignatures? (released|updated?)/i,
  },
  {
    title: 'Brute force',
    level: 'critical',
    patterns: [/\bbrute.?force\b/i, /\b(multiple|repeated) (failed log-?ins?|authentication failures)\b/i],
  },
  {
    title: 'Account locked',
    level: 'warning',
    patterns: [/\baccount (was |has been )?(locked|lockout)\b/i],
  },
  {
    title: 'Unauthorized access',
    level: 'warning',
    patterns: [/\bunauthori[sz]ed\b/i, /\baccess denied\b/i, /\binvalid api token\b/i],
  },
  {
    title: 'Request flood',
    level: 'warning',
    patterns: [/\btoo many requests\b/i, /\brate limit exceeded\b/i],
  },
  {
    title: 'Suspicious activity',
    level: 'warning',
    patterns: [/\b(suspicious|suspected|malicious)\b/i, /\bunusual request\b/i, /\bhigh rate of 404/i],
  },
];

// These alerts need `count` events from the same address within `period`
const BRUTE_FORCE = { title: 'Brute force', level: 'critical', count: 5, period: 10 * MINUTE, test: isFailedLogin };
const THRESHOLDS = [
  BRUTE_FORCE,
  { title: 'Vulnerability scanner', level: 'warning', count: 20, period: MINUTE, test: (e) => isPage(e) && isNotFound(e) },
  { title: 'Request flood', level: 'warning', count: 60, period: MINUTE, test: isPage },
  { title: 'Repeated errors', level: 'info', count: 10, period: 10 * MINUTE, test: (e) => isError(e) && !isFailedLogin(e) },
];

// A login that succeeds right after a brute force: the password was probably found
const INTRUSION = { title: 'Login after a brute force', level: 'critical' };

module.exports = { ATTACKS, REPORTS, THRESHOLDS, BRUTE_FORCE, INTRUSION, isHttpRequest, isFailedLogin, isLogin, isError };
