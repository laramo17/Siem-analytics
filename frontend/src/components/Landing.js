import React, { useState, useEffect } from 'react';
import { useNavigate } from "react-router-dom";
import {
  Upload,
  FileText,
  Database,
  AlertCircle,
  Trash2,
  Play,
  Shield,
  Activity,
  Zap,
  Lock,
  Server,
  Eye,
  TrendingUp,
  Users,
  Globe,
  User,
  Settings,
  History,
  LogOut,
  ChevronDown
} from 'lucide-react';

import './Landing.css';
import { uploadFile } from '../services/uploadService';
import useAuth from '../hooks/useAuth';
import { getProfile, updatePassword } from '../services/authService';

export default function Landing() {
  const navigate = useNavigate();
  const { logout, token } = useAuth();
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [currentFile, setCurrentFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [profileEmail, setProfileEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  // Open file selector
  const handleUploadClick = () => {
    document.getElementById('file-input')?.click();
  };

  // Files selected via "Browse"
  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    addFiles(files);
    e.target.value = '';
  };

  // File drop handling
  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const files = Array.from(e.dataTransfer.files);
      addFiles(files);
      e.dataTransfer.clearData();
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  };

  const addFiles = (files) => {
    const newFiles = files.map(file => ({
      id: Date.now() + Math.random(),
      name: file.name,
      size: file.size,
      type: file.type,
      lastModified: file.lastModified,
      file: file,
      status: 'uploaded',
      uploadTime: new Date().toLocaleString()
    }));
    setUploadedFiles(prev => [...prev, ...newFiles]);
  };

  const handleFileProcess = async (fileData) => {
    const token = localStorage.getItem('userToken');
    if (!token) {
      alert('Please login before uploading a file.');
      return;
    }

    try {
      setCurrentFile(fileData);
      
      const result = await uploadFile(fileData.file, token);
      console.log('Upload result:', result);

      if (result.file?.id) {
        navigate(`/analytics/${result.file.id}`);
      } else {
        alert(`Error: ${result.message || 'No file ID returned from backend.'}`);
      }
    } catch (error) {
      console.error("Upload failed:", error);
      alert("Failed to upload file");
    }
  };

  const removeFile = (fileId) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== fileId));
    if (currentFile?.id === fileId) setCurrentFile(null);
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (fileName) => {
    const extension = fileName.split('.').pop().toLowerCase();
    if (['log', 'txt'].includes(extension)) return <FileText className="icon-sm" />;
    if (['csv', 'json', 'xml'].includes(extension)) return <Database className="icon-sm" />;
    return <FileText className="icon-sm" />;
  };

  const features = [
    { icon: Shield, title: "Advanced Security", desc: "Real-time threat detection and analysis" },
    { icon: Activity, title: "Live Monitoring", desc: "24/7 system activity tracking" },
    { icon: Zap, title: "Rapid Response", desc: "Instant alert and notification system" },
    { icon: TrendingUp, title: "Analytics", desc: "Comprehensive security insights" }
  ];

  const stats = [
    { icon: Eye, label: "Events Monitored", value: "24M+" },
    { icon: Lock, label: "Threats Blocked", value: "12K+" },
    { icon: Server, label: "Systems Protected", value: "850+" },
    { icon: Users, label: "Active Users", value: "2.4K+" }
  ];

  useEffect(() => {
    let mounted = true;
    const fetchProfile = async () => {
      if (showProfileModal && token) {
        setProfileErr('');
        setProfileMsg('');
        try {
          const data = await getProfile(token);
          if (mounted) setProfileEmail(data.email || '');
        } catch (e) {
          if (mounted) setProfileErr(e.message || 'Failed to load profile');
        }
      }
    };
    fetchProfile();
    return () => { mounted = false; };
  }, [showProfileModal, token]);

  const onSubmitPassword = async (e) => {
    e.preventDefault();
    setProfileErr('');
    setProfileMsg('');
    if (!newPassword || newPassword.length < 6) {
      setProfileErr('Password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      setProfileErr('Passwords do not match');
      return;
    }
    try {
      await updatePassword(token, newPassword);
      setProfileMsg('Password updated successfully');
      setNewPassword('');
      setConfirmPassword('');
    } catch (e) {
      setProfileErr(e.message || 'Failed to update password');
    }
  };

  return (
    <div className="landing">
      {/* Background */}
      <div className="landing-bg">
        <div className="bg-circle purple"></div>
        <div className="bg-circle blue delay-2000"></div>
        <div className="bg-circle pink delay-4000"></div>
      </div>

      {/* Navbar */}
      <nav className="navbar">
        <div className="nav-container">
          <div className="nav-left">
            <div className="logo"><Shield className="icon" /></div>
            <div>
              <h1>CyberGuard</h1>
              <p>SIEM Platform</p>
            </div>
          </div>
          <div className="nav-right">
            <div className="system-status"><span className="status-dot"></span>System Online</div>
            <Globe className="icon" />
            <div className="profile-dropdown-container">
              <button 
                className="profile-btn"
                onClick={() => setShowProfileDropdown(!showProfileDropdown)}
              >
                <User className="icon" />
                <ChevronDown className="icon" />
              </button>
              {showProfileDropdown && (
                <div className="profile-dropdown">
                  <div className="profile-header">
                    <User className="icon" />
                    <span>User Profile</span>
                  </div>
                  <button 
                    className="dropdown-item"
                    onClick={() => {
                      setShowProfileModal(true);
                      setShowProfileDropdown(false);
                    }}
                  >
                    <Settings className="icon" />
                    Profile Settings
                  </button>
                  {/* <button 
                    className="dropdown-item"
                    onClick={() => {
                      setShowHistoryModal(true);
                      setShowProfileDropdown(false);
                    }}
                  >
                   <History className="icon" />
                    Log History
                  </button> */}
                  <button 
                    className="dropdown-item logout"
                    onClick={() => {
                      logout();
                      setShowProfileDropdown(false);
                    }}
                  >
                    <LogOut className="icon" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="hero">
        <AlertCircle className="hero-icon" />
        <h1>SIEM Dashboard</h1>
        <p>Advanced Security Information and Event Management System for comprehensive threat detection and analysis</p>

        <div className="stats">
          {stats.map((stat, i) => (
            <div key={i} className="stat-card">
              <stat.icon className="icon" />
              <div className="stat-value">{stat.value}</div>
              <div className="stat-label">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Content */}
      <section className="content">
        {/* Upload Section */}
        <div className="upload-section">
          <div className="upload-header">
            <Upload className="icon" />
            <div>
              <h2>File Analysis</h2>
              <p>Upload security logs for analysis</p>
            </div>
          </div>

          <div
            className={`upload-box ${dragActive ? 'drag-active' : ''}`}
            onClick={handleUploadClick}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
          >
            <Upload className="upload-icon" />
            <h3>Déposez vos fichiers ici ou cliquez pour parcourir</h3>
            <p>Formats supportés : .log, .csv, .json, .txt, .xml</p>
          </div>

          <input
            type="file"
            id="file-input"
            style={{ display: 'none' }}
            onChange={handleFileChange}
            multiple
            accept=".log,.csv,.json,.txt,.xml"
          />

          {uploadedFiles.length > 0 && (
            <div className="uploaded-list">
              {uploadedFiles.map(file => (
                <div key={file.id} className="file-item">
                  <div className="file-info">
                    <div className="file-icon">{getFileIcon(file.name)}</div>
                    <div className="file-meta">
                      <p className="file-name">{file.name}</p>
                      <p className="file-details">{formatFileSize(file.size)} • {file.uploadTime}</p>
                    </div>
                    <div className="file-actions">
                      <button 
                        style={{
                          background: 'rgba(16, 185, 129, 0.2)',
                          border: '1px solid rgba(16, 185, 129, 0.5)',
                          borderRadius: '0.5rem',
                          padding: '0.5rem',
                          color: 'white',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          zIndex: 100,
                          position: 'relative'
                        }}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          console.log('Process button clicked for file:', file.name);
                          handleFileProcess(file);
                        }} 
                        title="Process"
                      >
                        <Play style={{ width: '16px', height: '16px' }} />
                      </button>
                      <button 
                        style={{
                          background: 'rgba(239, 68, 68, 0.2)',
                          border: '1px solid rgba(239, 68, 68, 0.5)',
                          borderRadius: '0.5rem',
                          padding: '0.5rem',
                          color: 'white',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          zIndex: 100,
                          position: 'relative'
                        }}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          console.log('Remove button clicked for file:', file.id);
                          removeFile(file.id);
                        }} 
                        title="Remove"
                      >
                        <Trash2 style={{ width: '16px', height: '16px' }} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Features */}
        <div className="features">
          <h2>Platform Features</h2>
          {features.map((feature, i) => (
            <div key={i} className="feature-card">
              <feature.icon className="icon" />
              <div>
                <h3>{feature.title}</h3>
                <p>{feature.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <p>&copy; 2025 CyberGuard SIEM Platform. Advanced Security Solutions.</p>
      </footer>

      {/* Profile Modal */}
      {showProfileModal && (
        <div className="modal-overlay" onClick={() => setShowProfileModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Profile Settings</h3>
              <button className="close-btn" onClick={() => setShowProfileModal(false)}>×</button>
            </div>
            <form onSubmit={onSubmitPassword}>
              <div className="form-group">
                <label htmlFor="email">Email:</label>
                <input type="email" id="email" value={profileEmail} readOnly />
              </div>
              <div className="form-group">
                <label htmlFor="newpass">New Password:</label>
                <input type="password" id="newpass" value={newPassword} onChange={(e)=>setNewPassword(e.target.value)} />
              </div>
              <div className="form-group">
                <label htmlFor="confirmpass">Confirm Password:</label>
                <input type="password" id="confirmpass" value={confirmPassword} onChange={(e)=>setConfirmPassword(e.target.value)} />
              </div>
              {profileErr && <div className="error-message" style={{ marginBottom: '0.75rem' }}>{profileErr}</div>}
              {profileMsg && <div style={{ color: 'green', marginBottom: '0.75rem' }}>{profileMsg}</div>}
              <div className="btn-group">
                <button type="button" className="btn btn-secondary" onClick={() => setShowProfileModal(false)}>
                  Close
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* History Modal */}
      {showHistoryModal && (
        <div className="modal-overlay" onClick={() => setShowHistoryModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Log History</h3>
              <button className="close-btn" onClick={() => setShowHistoryModal(false)}>×</button>
            </div>
            <div>
              <div className="history-item">
                <h4>test_log.txt</h4>
                <div className="history-meta">
                  <span>Uploaded: 2025-01-15 14:30:00</span>
                  <span>Size: 1.2 KB</span>
                  <span>Status: Analyzed</span>
                </div>
              </div>
              <div className="history-item">
                <h4>security_events.csv</h4>
                <div className="history-meta">
                  <span>Uploaded: 2025-01-14 09:15:00</span>
                  <span>Size: 2.8 KB</span>
                  <span>Status: Analyzed</span>
                </div>
              </div>
              <div className="history-item">
                <h4>access_logs.log</h4>
                <div className="history-meta">
                  <span>Uploaded: 2025-01-13 16:45:00</span>
                  <span>Size: 5.1 KB</span>
                  <span>Status: Analyzed</span>
                </div>
              </div>
              <div className="empty-state">
                <p>No more log files in history</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}