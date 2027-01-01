import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity, ChevronDown, FileText, KeyRound, LogOut, ScanSearch, Settings, Shield, ShieldAlert, Trash2, Upload, User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatSize } from '../services/format';
import ProfileModal from './ProfileModal';
import './Landing.css';

const DETECTIONS = [
  { icon: KeyRound, title: 'Brute force', desc: '5 failed logins in 10 minutes, and logins that succeed right after' },
  { icon: ShieldAlert, title: 'Web attacks', desc: 'SQL injection, cross-site scripting and path traversal, even when encoded' },
  { icon: ScanSearch, title: 'Scanners', desc: 'Scanning tools, admin page probes and bursts of missing pages' },
  { icon: Activity, title: 'Abnormal traffic', desc: 'More than 60 pages per minute or repeated errors from one address' },
];

export default function Landing() {
  const navigate = useNavigate();
  const { api, logout } = useAuth();
  const fileInput = useRef(null);
  const [files, setFiles] = useState(null);
  const [error, setError] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const loadFiles = () =>
    api.getFiles().then((data) => setFiles(data.files), (err) => setError(err.message));

  useEffect(() => {
    loadFiles();
  }, [api]);

  // One file opens its report. Several files are added to the list.
  const uploadFiles = async (selected) => {
    if (selected.length === 0 || isUploading) return;
    setError('');
    setIsUploading(true);
    try {
      let last;
      for (const file of selected) last = await api.uploadFile(file);
      if (selected.length === 1) return navigate(`/analytics/${last.file.id}`);
    } catch (err) {
      setError(err.message);
    }
    setIsUploading(false);
    loadFiles();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    uploadFiles([...e.dataTransfer.files]);
  };

  const deleteFile = async (file) => {
    if (!window.confirm(`Delete ${file.filename}?`)) return;
    setError('');
    try {
      await api.deleteFile(file.id);
      setFiles((list) => list.filter((f) => f.id !== file.id));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="landing">
      <div className="landing-bg" aria-hidden="true">
        <div className="bg-circle purple"></div>
        <div className="bg-circle blue"></div>
        <div className="bg-circle pink"></div>
      </div>

      <header className="navbar">
        <div className="nav-container">
          <div className="nav-left">
            <Shield className="logo" />
            <div>
              <strong>CyberGuard</strong>
              <p>SIEM Platform</p>
            </div>
          </div>
          <div className="profile-dropdown-container">
            <button className="profile-btn" aria-label="Account" aria-expanded={isMenuOpen} onClick={() => setIsMenuOpen(!isMenuOpen)}>
              <User />
              <ChevronDown />
            </button>
            {isMenuOpen && (
              <div className="profile-dropdown">
                <button
                  className="dropdown-item"
                  onClick={() => {
                    setIsProfileOpen(true);
                    setIsMenuOpen(false);
                  }}
                >
                  <Settings /> Profile Settings
                </button>
                <button className="dropdown-item logout" onClick={logout}>
                  <LogOut /> Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main>
        <section className="hero">
          <h1>SIEM Dashboard</h1>
          <p>Upload a log file and see the attacks it contains, when they happened and where they came from.</p>
        </section>

        <div className="content">
          <section className="panel">
            <h2><Upload /> File Analysis</h2>
            <button
              className={`upload-box ${isDragging ? 'drag-active' : ''}`}
              disabled={isUploading}
              onClick={() => fileInput.current.click()}
              onDrop={handleDrop}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
            >
              <Upload className="upload-icon" />
              <strong>{isUploading ? 'Uploading...' : 'Drop your files here or click to browse'}</strong>
              <span>.log, .csv or .txt, up to 10 MB</span>
              <span>SSH, Apache, Nginx and application logs</span>
            </button>
            <input
              ref={fileInput}
              type="file"
              hidden
              multiple
              accept=".log,.csv,.txt"
              onChange={(e) => {
                uploadFiles([...e.target.files]);
                e.target.value = '';
              }}
            />
            {error && <p className="landing-error" role="alert">{error}</p>}

            <h3>Recent files</h3>
            {files?.length === 0 && <p className="empty-state">Your files will appear here.</p>}
            <ul className="file-list">
              {files?.map((file) => (
                <li key={file.id}>
                  <Link to={`/analytics/${file.id}`}>
                    <FileText />
                    <span>
                      <strong>{file.filename}</strong>
                      <small>{formatSize(file.size)} • {new Date(file.uploadedAt).toLocaleString('en-GB')}</small>
                    </span>
                  </Link>
                  <button aria-label={`Delete ${file.filename}`} title="Delete" onClick={() => deleteFile(file)}>
                    <Trash2 />
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="panel">
            <h2>What it detects</h2>
            {DETECTIONS.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="feature-card">
                <Icon />
                <div>
                  <h3>{title}</h3>
                  <p>{desc}</p>
                </div>
              </div>
            ))}
            <p className="feature-note">
              Attacks already reported by an application or an antivirus are listed too: malware, locked accounts, refused accesses.
            </p>
          </section>
        </div>
      </main>

      {isProfileOpen && <ProfileModal onClose={() => setIsProfileOpen(false)} />}
    </div>
  );
}
