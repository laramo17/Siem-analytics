# SIEM - Log analysis and attack detection

[![tests](https://github.com/laramo17/Siem-analytics/actions/workflows/tests.yml/badge.svg)](https://github.com/laramo17/Siem-analytics/actions/workflows/tests.yml)

A web app that reads a log file and lists the attacks it contains: what, when, and from which IP address.

**Node.js, Express, MySQL, React, Vite, Recharts**

![Report of a real SSH log: 11 brute force alerts](docs/report.png)

## Results on real logs

Two public log files. The thresholds for web traffic were adjusted on the second one.

| File | Lines | Alerts |
| --- | --- | --- |
| [OpenSSH server](https://github.com/logpai/loghub/tree/master/OpenSSH) | 2,000 | 11 addresses running a brute force attack. A separate script counting on the raw file finds the same 11 addresses and the same number of attempts. |
| [Apache web site](https://github.com/elastic/examples/tree/master/Common%20Data%20Formats/apache_logs) | 10,000 | 35 bots looking for an admin page the site does not have, and no critical or warning alert. |

## What it detects

| Alert | Level | Condition |
| --- | --- | --- |
| Brute force | critical | 5 failed logins from one address in 10 minutes |
| Login after a brute force | critical | a login that succeeds right after: the password was probably found |
| SQL injection, cross-site scripting, path traversal | critical | attack found in a message, even URL-encoded or hidden behind SQL comments |
| Malware | critical | reported by an antivirus or an application |
| Vulnerability scanner | warning | a known tool (sqlmap, Nikto...) or 20 missing pages in 1 minute |
| Request flood | warning | 60 pages in 1 minute, images and scripts not counted |
| Account locked, unauthorized access, suspicious activity | warning | reported by an application |
| Repeated errors | info | 10 errors from one address in 10 minutes |
| Admin page probe | info | request for an admin page that does not exist |

Each alert groups all matching events from one address. The rules and their thresholds are in [rules.js](backend/services/rules.js).

![Alerts of a web attack sample](docs/alerts.png)

**Supported files:** SSH (syslog), Apache and Nginx access logs, CSV with or without a header, and plain text (`date LEVEL message`). `.log`, `.csv` or `.txt`, up to 10 MB.

## Run

Requirements: Node.js 22.12 or later, and a MySQL server with an empty `siem` database.

```bash
cp .env.example .env      # then fill in JWT_SECRET and DB_PASSWORD
npm install
npm run build             # builds the frontend
npm start                 # http://localhost:5000
```

Create an account, then upload a file from [samples/](samples).

To work on the frontend, keep the backend running and start `npm start` in `frontend/` (http://localhost:3000).

## Tests

```bash
npm test
```

The tests cover the log formats, every sample file, encoded attacks, harmless lines that must raise no alert, and the API. They need MySQL and use their own `siem_test` database.

## Structure

```
backend/
  services/logParser.js     log text -> events
  services/rules.js         detection rules
  services/logAnalyzer.js   events -> alerts, timeline, addresses
  controllers, routes, models, middleware
  tests/
frontend/src/               React pages
samples/                    example logs
```

## Security of the app

- Passwords are hashed with bcrypt, and login is blocked for 15 minutes after 10 failures.
- Each account only sees its own files.
- Binary files and files over 10 MB are refused, and server errors never show internal details.

## Limits

- Files are uploaded by hand: there is no live collection from servers.
- Rules find known patterns only. An attack spread over many addresses, or slower than the thresholds, is missed.
- The analysis runs inside the web server: a 10 MB file takes about 3 seconds, during which other requests wait.
