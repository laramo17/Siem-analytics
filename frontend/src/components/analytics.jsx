  import React, { useState, useEffect } from 'react';
  import {
    AlertTriangle,
    Shield,
    Activity,
    Eye,
    TrendingUp,
    Globe,
    Clock,
    Download,
    ArrowLeft,
    AlertCircle,
    CheckCircle,
    XCircle,
    Zap
  } from 'lucide-react';
  import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';

  export default function AnalyticsDashboard({ fileData, onBack }) {
    const [analytics, setAnalytics] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('overview');

    // Mock analytics data - replace with your API call
    useEffect(() => {
      const fetchAnalytics = async () => {
        setIsLoading(true);
        
        // Simulate API call to your log analyzer
        setTimeout(() => {
          setAnalytics({
            summary: {
              totalEvents: 15847,
              threatsDetected: 23,
              criticalAlerts: 5,
              riskScore: 67
            },
            alerts: [
              { id: 1, type: 'critical', message: '🚨 IP 192.168.1.100 suspecte : 12 tentatives de connexion échouées', time: '2024-08-14 14:32:15', ip: '192.168.1.100' },
              { id: 2, type: 'warning', message: '🦠 Activité potentiellement malveillante détectée depuis IP 10.0.0.45', time: '2024-08-14 14:28:42', ip: '10.0.0.45' },
              { id: 3, type: 'critical', message: '🚨 Tentative possible de SQL Injection détectée depuis IP 203.0.113.12', time: '2024-08-14 14:25:18', ip: '203.0.113.12' },
              { id: 4, type: 'warning', message: '📈 IP 172.16.0.88 suspecte : 245 requêtes (possible scan ou DDoS)', time: '2024-08-14 14:20:33', ip: '172.16.0.88' },
              { id: 5, type: 'info', message: '⚠️ IP 192.168.1.55 suspecte : 15 erreurs détectées', time: '2024-08-14 14:15:27', ip: '192.168.1.55' }
            ],
            timeSeriesData: [
              { time: '10:00', events: 120, threats: 2 },
              { time: '11:00', events: 180, threats: 1 },
              { time: '12:00', events: 250, threats: 4 },
              { time: '13:00', events: 320, threats: 3 },
              { time: '14:00', events: 280, threats: 8 },
              { time: '15:00', events: 190, threats: 5 }
            ],
            ipStats: [
              { ip: '192.168.1.100', requests: 1250, threats: 8, status: 'blocked' },
              { ip: '10.0.0.45', requests: 890, threats: 5, status: 'monitoring' },
              { ip: '203.0.113.12', requests: 2100, threats: 12, status: 'blocked' },
              { ip: '172.16.0.88', requests: 3200, threats: 3, status: 'monitoring' },
              { ip: '192.168.1.55', requests: 750, threats: 2, status: 'allowed' }
            ],
            threatTypes: [
              { name: 'SQL Injection', value: 8, color: '#ef4444' },
              { name: 'Brute Force', value: 12, color: '#f97316' },
              { name: 'Malware', value: 5, color: '#eab308' },
              { name: 'DDoS', value: 3, color: '#22c55e' }
            ],
            logLevels: [
              { level: 'ERROR', count: 145 },
              { level: 'WARN', count: 89 },
              { level: 'INFO', count: 523 },
              { level: 'DEBUG', count: 234 }
            ]
          });
          setIsLoading(false);
        }, 1500);
      };

      fetchAnalytics();
    }, [fileData]);

    const getRiskLevel = (score) => {
      if (score >= 80) return { label: 'Critical', color: 'text-red-500', bg: 'bg-red-100' };
      if (score >= 60) return { label: 'High', color: 'text-orange-500', bg: 'bg-orange-100' };
      if (score >= 40) return { label: 'Medium', color: 'text-yellow-500', bg: 'bg-yellow-100' };
      return { label: 'Low', color: 'text-green-500', bg: 'bg-green-100' };
    };

    const getAlertIcon = (type) => {
      switch (type) {
        case 'critical': return <XCircle className="w-5 h-5 text-red-500" />;
        case 'warning': return <AlertTriangle className="w-5 h-5 text-orange-500" />;
        default: return <AlertCircle className="w-5 h-5 text-blue-500" />;
      }
    };

    if (isLoading) {
      return (
        <div className="min-h-screen bg-gray-900 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-400 mx-auto mb-4"></div>
            <h3 className="text-xl font-semibold text-white mb-2">Analyzing Log File</h3>
            <p className="text-gray-400">Processing {fileData?.name}...</p>
          </div>
        </div>
      );
    }

    const riskLevel = getRiskLevel(analytics.summary.riskScore);

    return (
      <div className="min-h-screen bg-gray-900 text-white">
        {/* Header */}
        <div className="bg-gray-800 border-b border-gray-700">
          <div className="max-w-7xl mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <button
                  onClick={onBack}
                  className="flex items-center space-x-2 text-gray-400 hover:text-white transition-colors"
                >
                  <ArrowLeft className="w-5 h-5" />
                  <span>Back to Upload</span>
                </button>
                <div className="h-6 w-px bg-gray-600"></div>
                <div>
                  <h1 className="text-xl font-bold text-white">Security Analysis Report</h1>
                  <p className="text-sm text-gray-400">{fileData?.name}</p>
                </div>
              </div>
              <div className="flex items-center space-x-4">
                <div className={`px-3 py-1 rounded-full text-sm font-medium ${riskLevel.bg} ${riskLevel.color}`}>
                  Risk Level: {riskLevel.label}
                </div>
                <button className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg transition-colors">
                  <Download className="w-4 h-4" />
                  <span>Export Report</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-gray-800 border-b border-gray-700">
          <div className="max-w-7xl mx-auto px-6">
            <nav className="flex space-x-8">
              {['overview', 'alerts', 'analytics', 'ips'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`py-4 px-2 border-b-2 font-medium text-sm capitalize transition-colors ${
                    activeTab === tab
                      ? 'border-blue-400 text-blue-400'
                      : 'border-transparent text-gray-400 hover:text-gray-300'
                  }`}
                >
                  {tab === 'ips' ? 'IP Analysis' : tab}
                </button>
              ))}
            </nav>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-6 py-8">
          {activeTab === 'overview' && (
            <div className="space-y-8">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-gray-800 rounded-xl p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-400 text-sm">Total Events</p>
                      <p className="text-3xl font-bold text-white">{analytics.summary.totalEvents.toLocaleString()}</p>
                    </div>
                    <Activity className="w-8 h-8 text-blue-400" />
                  </div>
                </div>
                <div className="bg-gray-800 rounded-xl p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-400 text-sm">Threats Detected</p>
                      <p className="text-3xl font-bold text-orange-400">{analytics.summary.threatsDetected}</p>
                    </div>
                    <Shield className="w-8 h-8 text-orange-400" />
                  </div>
                </div>
                <div className="bg-gray-800 rounded-xl p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-400 text-sm">Critical Alerts</p>
                      <p className="text-3xl font-bold text-red-400">{analytics.summary.criticalAlerts}</p>
                    </div>
                    <AlertTriangle className="w-8 h-8 text-red-400" />
                  </div>
                </div>
                <div className="bg-gray-800 rounded-xl p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-400 text-sm">Risk Score</p>
                      <p className={`text-3xl font-bold ${riskLevel.color}`}>{analytics.summary.riskScore}/100</p>
                    </div>
                    <Zap className={`w-8 h-8 ${riskLevel.color}`} />
                  </div>
                </div>
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Timeline Chart */}
                <div className="bg-gray-800 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-white mb-4">Activity Timeline</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={analytics.timeSeriesData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="time" stroke="#9ca3af" />
                      <YAxis stroke="#9ca3af" />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }}
                        labelStyle={{ color: '#f3f4f6' }}
                      />
                      <Line type="monotone" dataKey="events" stroke="#3b82f6" strokeWidth={2} />
                      <Line type="monotone" dataKey="threats" stroke="#ef4444" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                {/* Threat Types Pie Chart */}
                <div className="bg-gray-800 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-white mb-4">Threat Distribution</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={analytics.threatTypes}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={120}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {analytics.threatTypes.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="mt-4 space-y-2">
                    {analytics.threatTypes.map((threat, index) => (
                      <div key={index} className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: threat.color }}></div>
                          <span className="text-sm text-gray-300">{threat.name}</span>
                        </div>
                        <span className="text-sm font-medium text-white">{threat.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Recent Alerts */}
              <div className="bg-gray-800 rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Recent Critical Alerts</h3>
                <div className="space-y-3">
                  {analytics.alerts.slice(0, 3).map((alert) => (
                    <div key={alert.id} className="flex items-start space-x-3 p-4 bg-gray-700 rounded-lg">
                      {getAlertIcon(alert.type)}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-white">{alert.message}</p>
                        <div className="flex items-center space-x-4 mt-2 text-xs text-gray-400">
                          <span className="flex items-center space-x-1">
                            <Clock className="w-3 h-3" />
                            <span>{alert.time}</span>
                          </span>
                          <span className="flex items-center space-x-1">
                            <Globe className="w-3 h-3" />
                            <span>{alert.ip}</span>
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'alerts' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-white">Security Alerts</h2>
                <div className="flex space-x-2">
                  <button className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-sm transition-colors">
                    Critical Only
                  </button>
                  <button className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm transition-colors">
                    All Alerts
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {analytics.alerts.map((alert) => (
                  <div key={alert.id} className="bg-gray-800 rounded-xl p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-4">
                        {getAlertIcon(alert.type)}
                        <div className="flex-1">
                          <p className="text-white font-medium">{alert.message}</p>
                          <div className="flex items-center space-x-6 mt-3 text-sm text-gray-400">
                            <span className="flex items-center space-x-2">
                              <Clock className="w-4 h-4" />
                              <span>{alert.time}</span>
                            </span>
                            <span className="flex items-center space-x-2">
                              <Globe className="w-4 h-4" />
                              <span>{alert.ip}</span>
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <button className="px-3 py-1 bg-blue-600 hover:bg-blue-700 rounded text-sm transition-colors">
                          Investigate
                        </button>
                        <button className="px-3 py-1 bg-gray-600 hover:bg-gray-700 rounded text-sm transition-colors">
                          Dismiss
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'analytics' && (
            <div className="space-y-8">
              <h2 className="text-2xl font-bold text-white">Detailed Analytics</h2>
              
              {/* Log Levels Chart */}
              <div className="bg-gray-800 rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Log Levels Distribution</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={analytics.logLevels}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="level" stroke="#9ca3af" />
                    <YAxis stroke="#9ca3af" />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }}
                      labelStyle={{ color: '#f3f4f6' }}
                    />
                    <Bar dataKey="count" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {activeTab === 'ips' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-white">IP Address Analysis</h2>
                <button className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-sm transition-colors">
                  Block Selected IPs
                </button>
              </div>

              <div className="bg-gray-800 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-700">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                          IP Address
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                          Requests
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                          Threats
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700">
                      {analytics.ipStats.map((ip, index) => (
                        <tr key={index} className="hover:bg-gray-700">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-white">
                            {ip.ip}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                            {ip.requests.toLocaleString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            <span className={`font-medium ${ip.threats > 5 ? 'text-red-400' : ip.threats > 2 ? 'text-orange-400' : 'text-green-400'}`}>
                              {ip.threats}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              ip.status === 'blocked' 
                                ? 'bg-red-100 text-red-800' 
                                : ip.status === 'monitoring'
                                ? 'bg-yellow-100 text-yellow-800'
                                : 'bg-green-100 text-green-800'
                            }`}>
                              {ip.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm space-x-2">
                            <button className="text-blue-400 hover:text-blue-300">View Details</button>
                            <button className="text-red-400 hover:text-red-300">Block</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }