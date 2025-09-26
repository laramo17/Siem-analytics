import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Shield,
  Activity,
  ArrowLeft,
  AlertCircle,
  XCircle,
  Download,
  TrendingUp,
  BarChart3,
  Globe
} from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell
} from 'recharts';
import './Analytics.css';
import { verifyToken } from '../services/authService';
import { fetchAnalytics } from '../services/logsService';

export default function AnalyticsDashboard() {
  const { fileId } = useParams();
  const navigate = useNavigate();

  const [analytics, setAnalytics] = useState(null);
  const [fileData, setFileData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [alertFilter, setAlertFilter] = useState('all'); // all | critical | warning | info

  useEffect(() => {
    if (!fileId) {
      console.error("No file ID provided in URL!");
      return;
    }

    const fetchData = async () => {
      setIsLoading(true);
      const token = localStorage.getItem('userToken');

      if (!token) {
        console.error('No user token found. Redirecting to login.');
        navigate('/login');
        return;
      }

      try {
        const valid = await verifyToken(token);
        if (!valid) {
          console.error('Token verification failed.');
          navigate('/login');
          return;
        }

        const data = await fetchAnalytics(fileId, token);
        setAnalytics(data);
        setFileData(data.file || { filename: `File ID: ${fileId}` });
        console.log('Fetched analytics:', data);

      } catch (err) {
        console.error('Error fetching analytics:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [fileId, navigate]);

  const getAlertIcon = (type) => {
    switch (type) {
      case 'critical': return <XCircle className="icon-critical" />;
      case 'warning': return <AlertTriangle className="icon-warning" />;
      default: return <AlertCircle className="icon-info" />;
    }
  };

  const COLORS = ["#FF4D4D", "#FFB84D", "#4DA6FF", "#66CC66"];

  if (isLoading) {
    return (
      <div className="loading-screen">
        <div className="loading-content">
          <div className="spinner"></div>
          <h3>Analyzing Log File</h3>
          <p>Processing {fileData?.filename || `ID ${fileId}`}...</p>
        </div>
      </div>
    );
  }

  if (!analytics) return <p>No analytics available for this file.</p>;

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div className="header-left">
          <button onClick={() => navigate(-1)} className="back-btn">
            <ArrowLeft /> <span>Back to Upload</span>
          </button>
          <h1>Security Analysis Report</h1>
          <p>{fileData?.filename}</p>
        </div>
        <div className="header-right">
          <button className="export-btn">
            <Download /> <span>Export Report</span>
          </button>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="tab-nav">
        {['overview', 'alerts', 'ips'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`tab-btn ${activeTab === tab ? 'active' : ''}`}
          >
            {tab === 'ips' ? 'IP Analysis' : tab}
          </button>
        ))}
      </nav>

      {/* Main Content */}
      <main className="dashboard-main">
        {activeTab === 'overview' && (
          <div>
            <h2>Overview</h2>
            <div className="stats-cards">
              <div className="card critical">Critical: {analytics.summary?.critical || 0}</div>
              <div className="card warning">Warnings: {analytics.summary?.warning || 0}</div>
              <div className="card info">Infos: {analytics.summary?.info || 0}</div>
              <div className="card total">Total Alerts: {analytics.alerts.length}</div>
            </div>

            {/* Traffic Graph */}
            {analytics.traffic && (
              <div className="chart-section">
                <h3><TrendingUp /> Traffic Over Time</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={analytics.traffic}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="time" />
                    <YAxis />
                    <Tooltip />
                    <Line type="monotone" dataKey="requests" stroke="#4DA6FF" strokeWidth={3} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Attack Sources */}
            {analytics.attackSources && (
              <div className="chart-section">
                <h3><Globe /> Attack Sources</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie data={analytics.attackSources} cx="50%" cy="50%" outerRadius={100} dataKey="value" label>
                      {analytics.attackSources.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        )}

        {activeTab === 'alerts' && (
          <div>
            <h2>Alerts</h2>
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
              {['all', 'critical', 'warning', 'info'].map((t) => (
                <button
                  key={t}
                  onClick={() => setAlertFilter(t)}
                  className={`tab-btn ${alertFilter === t ? 'active' : ''}`}
                  style={{ textTransform: 'capitalize' }}
                >
                  {t}
                  {t !== 'all' && (
                    <span style={{ marginLeft: 6, opacity: 0.7 }}>
                      {analytics.summary?.[t] ?? 0}
                    </span>
                  )}
                </button>
              ))}
            </div>
            {(() => {
              const list = alertFilter === 'all'
                ? analytics.alerts
                : analytics.alerts.filter(a => a.type === alertFilter);
              if (!list || list.length === 0) {
                return <div className="chart-section">No alerts for this filter.</div>;
              }
              return (
                <ul>
                  {list.map((a, i) => (
                    <li key={i} className={`alert ${a.type}`}>
                      {getAlertIcon(a.type)} {a.message || JSON.stringify(a)}
                    </li>
                  ))}
                </ul>
              );
            })()}
          </div>
        )}

        {activeTab === 'ips' && (
          <div>
            <h2>IP Statistics</h2>
            <ul>
              {Object.entries(analytics.ipStats || {}).map(([ip, stats]) => (
                <li key={ip}>
                  <strong>{ip}</strong> - Requests: {stats.totalRequests}, Failed logins: {stats.failedLogins}, Errors: {stats.errors}
                </li>
              ))}
            </ul>

            {/* BarChart des IPs */}
            <div className="chart-section">
              <h3><BarChart3 /> Requests per IP</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={Object.entries(analytics.ipStats || {}).map(([ip, s]) => ({ ip, ...s }))}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="ip" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="totalRequests" fill="#4DA6FF" />
                  <Bar dataKey="errors" fill="#FF4D4D" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
