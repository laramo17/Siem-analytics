import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Login.css';

export default function Login({ isNewAccount = false }) {
  const { api, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSending, setIsSending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsSending(true);
    try {
      const { token } = await (isNewAccount ? api.signup(email, password) : api.login(email, password));
      login(token);
    } catch (err) {
      setError(err.message);
      setIsSending(false);
    }
  };

  const title = isNewAccount ? 'Sign Up' : 'Login';
  return (
    <div className="app-auth-bg">
      <main className="login-container">
        <h1>{title}</h1>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input type="email" id="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              autoComplete={isNewAccount ? 'new-password' : 'current-password'}
              minLength={isNewAccount ? 8 : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {isNewAccount && <small>At least 8 characters</small>}
          </div>
          {error && <div className="error-message" role="alert">{error}</div>}
          <button type="submit" className="login-btn" disabled={isSending}>{title}</button>
        </form>
        <p className="create-account-link">
          {isNewAccount ? <Link to="/login">I already have an account</Link> : <Link to="/register">Create Account</Link>}
        </p>
      </main>
    </div>
  );
}
