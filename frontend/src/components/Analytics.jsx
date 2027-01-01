import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, AlertTriangle, ArrowLeft, Download, XCircle } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAuth } from '../context/AuthContext';
import { formatLogDate, formatNumber } from '../services/format';
import './Analytics.css';

const LEVELS = {
  critical: { label: 'Critical', Icon: XCircle },
  warning: { label: 'Warning', Icon: AlertTriangle },
  info: { label: 'Info', Icon: AlertCircle },
};
const BLUE = '#2a78d6';
const RED = '#d03b3b';

function Level({ name }) {
  const { label, Icon } = LEVELS[name];
  return <span className={`level ${name}`}><Icon /> {label}</span>;
}

// Long files are read by day, short ones by minute or second
function createTickFormat(timeline) {
  const duration = Date.parse(timeline.at(-1).time) - Date.parse(timeline[0].time);
  const HOUR = 3600 * 1000;
  if (duration > 48 * HOUR) return (iso) => iso.slice(5, 10);
  if (duration > HOUR / 6) return (iso) => iso.slice(11, 16);
  return (iso) => iso.slice(11, 19);
}

// Red part: events linked to an alert
function StackedBars({ data, layout, height, children }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout={layout} margin={{ right: 16 }} barCategoryGap={2}>
        {children}
        <Tooltip labelFormatter={(label) => (String(label).includes('T') ? `${formatLogDate(label)} UTC` : label)} cursor={{ fill: '#f1f5f9' }} />
        <Legend verticalAlign="top" align="left" height={32} itemSorter={null} formatter={(text) => <span className="legend-text">{text}</span>} />
        <Bar dataKey="normal" name="Other events" stackId="events" fill={BLUE} stroke="#fff" strokeWidth={1} maxBarSize={24} isAnimationActive={false} />
        <Bar dataKey="suspicious" name="Linked to an alert" stackId="events" fill={RED} stroke="#fff" strokeWidth={1} maxBarSize={24} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function Overview({ summary, timeline, ipStats, onShowAlerts }) {
  const split = (point) => ({ ...point, normal: point.events - point.suspicious });
  const sources = ipStats.toSorted((a, b) => b.events - a.events).slice(0, 10).map(split);
  return (
    <>
      <div className="stats-cards">
        {Object.entries(LEVELS).map(([name, { label }]) => (
          <button key={name} className={`card ${name}`} onClick={() => onShowAlerts(name)}>
            <strong>{formatNumber(summary[name])}</strong> {label}
          </button>
        ))}
        <div className="card">
          <strong>{formatNumber(summary.events)}</strong> Events
        </div>
        <div className="card">
          <strong>{formatNumber(summary.ips)}</strong> IP addresses
        </div>
      </div>

      {summary.undated > 0 && (
        <p className="note">{formatNumber(summary.undated)} lines have no readable date. They are searched for attacks but not shown over time.</p>
      )}

      {timeline.length > 0 && (
        <section className="panel-white">
          <h2>Events over time (UTC)</h2>
          <StackedBars data={timeline.map(split)} height={300}>
            <CartesianGrid vertical={false} stroke="#e2e8f0" />
            <XAxis dataKey="time" tickFormatter={createTickFormat(timeline)} minTickGap={30} tickLine={false} />
            <YAxis allowDecimals={false} width={48} tickLine={false} axisLine={false} />
          </StackedBars>
        </section>
      )}

      {sources.length > 0 && (
        <section className="panel-white">
          <h2>Most active addresses</h2>
          <StackedBars data={sources} layout="vertical" height={80 + sources.length * 30}>
            <CartesianGrid horizontal={false} stroke="#e2e8f0" />
            <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} />
            <YAxis type="category" dataKey="ip" width={130} interval={0} tickLine={false} />
          </StackedBars>
        </section>
      )}
    </>
  );
}

function Alerts({ alerts, summary, filter, onFilter }) {
  const total = summary.critical + summary.warning + summary.info;
  const list = filter === 'all' ? alerts : alerts.filter((alert) => alert.level === filter);
  return (
    <section className="panel-white">
      <div className="filters">
        {['all', ...Object.keys(LEVELS)].map((name) => (
          <button key={name} className="tab-btn" aria-pressed={filter === name} onClick={() => onFilter(name)}>
            {LEVELS[name]?.label || 'All'} ({formatNumber(name === 'all' ? total : summary[name])})
          </button>
        ))}
      </div>
      {alerts.length < total && <p className="note">Only the {alerts.length} most serious alerts are listed.</p>}
      {list.length === 0 ? (
        <p>No alerts.</p>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr><th>Level</th><th>Alert</th><th>Address</th><th className="number">Events</th><th>First seen (UTC)</th><th>Last seen (UTC)</th></tr>
            </thead>
            <tbody>
              {list.map((alert) => (
                <tr key={`${alert.title} ${alert.ip}`}>
                  <td><Level name={alert.level} /></td>
                  <td className="alert-title"><strong>{alert.title}</strong><code>{alert.example}</code></td>
                  <td>{alert.ip || 'Unknown'}</td>
                  <td className="number">{formatNumber(alert.count)}</td>
                  <td>{formatLogDate(alert.firstSeen)}</td>
                  <td>{formatLogDate(alert.lastSeen)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Addresses({ ipStats, summary }) {
  return (
    <section className="panel-white">
      {ipStats.length < summary.ips && <p className="note">First {ipStats.length} of {formatNumber(summary.ips)} addresses.</p>}
      {ipStats.length === 0 ? (
        <p>No IP address in this file.</p>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr><th>Address</th><th className="number">Alerts</th><th className="number">Events</th><th className="number">Failed logins</th><th className="number">Errors</th></tr>
            </thead>
            <tbody>
              {ipStats.map((row) => (
                <tr key={row.ip}>
                  <td>{row.ip}</td>
                  {['alerts', 'events', 'failedLogins', 'errors'].map((key) => (
                    <td key={key} className="number">{formatNumber(row[key])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function exportReport(report) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${report.file.filename}-report.json`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function Analytics() {
  const { fileId } = useParams();
  const { api } = useAuth();
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('overview');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    let isCurrent = true;
    api.getAnalysis(fileId).then(
      (data) => isCurrent && setReport(data),
      (err) => isCurrent && setError(err.message)
    );
    return () => {
      isCurrent = false;
    };
  }, [api, fileId]);

  const showAlerts = (level) => {
    setFilter(level);
    setTab('alerts');
  };

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div>
          <Link to="/" className="back-btn"><ArrowLeft /> Back to files</Link>
          <h1>Security Analysis Report</h1>
          <p>{report?.file.filename}</p>
        </div>
        {report && (
          <button className="export-btn" onClick={() => exportReport(report)}><Download /> Export Report (JSON)</button>
        )}
      </header>

      {error && <p role="alert">{error}</p>}
      {!report && !error && <p role="status">Analyzing the file...</p>}
      {report && (
        <>
          <nav className="tab-nav">
            {Object.entries({ overview: 'Overview', alerts: 'Alerts', ips: 'IP Analysis' }).map(([name, label]) => (
              <button key={name} className="tab-btn" aria-pressed={tab === name} onClick={() => setTab(name)}>{label}</button>
            ))}
          </nav>
          <main>
            {tab === 'overview' && <Overview {...report} onShowAlerts={showAlerts} />}
            {tab === 'alerts' && <Alerts {...report} filter={filter} onFilter={setFilter} />}
            {tab === 'ips' && <Addresses {...report} />}
          </main>
        </>
      )}
    </div>
  );
}
