import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';

const EMPTY = { current: '', next: '', confirm: '' };
const FIELDS = [
  { name: 'current', label: 'Current password', autoComplete: 'current-password' },
  { name: 'next', label: 'New password', autoComplete: 'new-password', minLength: 8 },
  { name: 'confirm', label: 'Confirm new password', autoComplete: 'new-password', minLength: 8 },
];

export default function ProfileModal({ onClose }) {
  const { api } = useAuth();
  const dialog = useRef(null);
  const [email, setEmail] = useState('');
  const [passwords, setPasswords] = useState(EMPTY);
  const [result, setResult] = useState(null); // { ok, text }

  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal();
    api.getProfile().then(
      (profile) => setEmail(profile.email),
      (err) => setResult({ ok: false, text: err.message })
    );
  }, [api]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (passwords.next !== passwords.confirm) return setResult({ ok: false, text: 'The passwords do not match' });
    try {
      const { message } = await api.updatePassword(passwords.current, passwords.next);
      setPasswords(EMPTY);
      setResult({ ok: true, text: message });
    } catch (err) {
      setResult({ ok: false, text: err.message });
    }
  };

  return (
    <dialog ref={dialog} className="modal" onClose={onClose}>
      <h2>Profile Settings</h2>
      <p>{email}</p>
      <form onSubmit={handleSubmit}>
        {FIELDS.map(({ name, label, ...props }) => (
          <label key={name}>
            {label}
            <input
              type="password"
              required
              value={passwords[name]}
              onChange={(e) => setPasswords({ ...passwords, [name]: e.target.value })}
              {...props}
            />
          </label>
        ))}
        {result && <p className={result.ok ? 'modal-success' : 'modal-error'} role="status">{result.text}</p>}
        <div className="modal-actions">
          <button type="button" onClick={onClose}>Close</button>
          <button type="submit" className="primary">Update password</button>
        </div>
      </form>
    </dialog>
  );
}
