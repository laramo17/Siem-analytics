// Very lightweight parser that supports CSV with headers or plain text logs.
// Expected CSV headers include at least: timestamp, level, message, ip_address (optional)
function parseCSVLogs(rawText) {
  if (!rawText || typeof rawText !== 'string') return [];

  const text = rawText.trim();
  if (text.length === 0) return [];

  const lines = text.split(/\r?\n/);
  if (lines.length === 0) return [];

  // If looks like CSV (has commas in header), parse as CSV
  const headerLine = lines[0];
  const isCsv = headerLine.includes(',');

  if (isCsv) {
    const headers = headerLine.split(',').map(h => h.trim().toLowerCase());
    const timestampIdx = headers.indexOf('timestamp');
    const levelIdx = headers.indexOf('level');
    const messageIdx = headers.indexOf('message');
    const ipIdx = headers.indexOf('ip_address');

    const results = [];
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      if (!line) continue;
      const cols = line.split(',');
      // Naive CSV split; acceptable for simple logs
      results.push({
        timestamp: timestampIdx >= 0 ? cols[timestampIdx]?.trim() : undefined,
        level: levelIdx >= 0 ? cols[levelIdx]?.trim() : undefined,
        message: messageIdx >= 0 ? cols[messageIdx]?.trim() : line.trim(),
        ip_address: ipIdx >= 0 ? cols[ipIdx]?.trim() : undefined,
      });
    }
    return results;
  }

  // Fallback: parse as generic text lines like: "2025-09-26T12:00:00Z ERROR 1.2.3.4 Failed login ..."
  const results = [];
  for (const line of lines) {
    if (!line) continue;
    const match = line.match(/^(\S+)\s+(INFO|WARN|WARNING|ERROR|CRITICAL|FATAL)\s+(\d+\.\d+\.\d+\.\d+)?\s*(.*)$/i);
    results.push({
      timestamp: match ? match[1] : undefined,
      level: match ? match[2] : undefined,
      ip_address: match ? match[3] : undefined,
      message: match ? match[4] : line,
    });
  }
  return results;
}

function analyzeLogs(logText) {
  const alerts = [];
  const logs = parseCSVLogs(logText);

  const ipStats = {};
  const traffic = {};
  const attackSources = {};

  for (const log of logs) {
    const ip = log.ip_address;
    const time = log.timestamp?.split(" ")[0]; // group by day (or hour if logs are detailed)

    if (!ipStats[ip]) {
      ipStats[ip] = { failedLogins: 0, totalRequests: 0, errors: 0 };
    }

    ipStats[ip].totalRequests++;

    // Group traffic
    if (time) {
      traffic[time] = (traffic[time] || 0) + 1;
    }

    // Failed login
    if (/Failed login|Authentication failed/i.test(log.message)) {
      ipStats[ip].failedLogins++;
    }

    // Errors
    if (/ERROR|CRITICAL|FATAL/i.test(log.level)) {
      ipStats[ip].errors++;
    }

    // SQL Injection
    if (/UNION SELECT|DROP TABLE|INSERT INTO|SQL Injection/i.test(log.message)) {
      alerts.push({ type: "critical", message: `🚨 SQL Injection détectée depuis IP ${ip}` });
      attackSources[ip] = (attackSources[ip] || 0) + 1;
    }

    // Malware
    if (/malware|virus|trojan/i.test(log.message)) {
      alerts.push({ type: "warning", message: `🦠 Malware détecté depuis IP ${ip}` });
      attackSources[ip] = (attackSources[ip] || 0) + 1;
    }
  }

  // Analyze IP stats
  for (const [ip, stats] of Object.entries(ipStats)) {
    if (stats.failedLogins > 5) {
      alerts.push({ type: "critical", message: `🚨 ${ip} : ${stats.failedLogins} tentatives échouées.` });
    }
    if (stats.errors > 10) {
      alerts.push({ type: "warning", message: `⚠️ ${ip} : ${stats.errors} erreurs.` });
    }
    if (stats.totalRequests > 200) {
      alerts.push({ type: "info", message: `📈 ${ip} : ${stats.totalRequests} requêtes (scan ou DDoS).` });
    }
  }

  // Build summary
  const summary = {
    critical: alerts.filter(a => a.type === "critical").length,
    warning: alerts.filter(a => a.type === "warning").length,
    info: alerts.filter(a => a.type === "info").length
  };

  // Convert objects to arrays for charts
  const trafficArr = Object.entries(traffic).map(([time, requests]) => ({ time, requests }));
  const attackSourcesArr = Object.entries(attackSources).map(([ip, value]) => ({ name: ip, value }));

  return { alerts, ipStats, summary, traffic: trafficArr, attackSources: attackSourcesArr };
}

module.exports = { analyzeLogs };
