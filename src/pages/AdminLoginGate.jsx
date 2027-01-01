import React, { useState } from 'react';
import { apiUrl } from '../api.js';
import { Icon } from '../components/common/Icon.jsx';

export default function AdminLoginGate({ onSuccess, navigate, setToast }) {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!password) {
      setErrorMsg('Please enter the admin password.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(apiUrl('/api/auth/admin-login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      setLoading(false);

      if (data.success && data.token) {
        sessionStorage.setItem('aanur_admin_token', data.token);
        if (setToast) setToast('Admin access granted.');
        if (onSuccess) onSuccess(data.token);
      } else {
        setErrorMsg(data.error || 'Incorrect admin password.');
      }
    } catch {
      setLoading(false);
      setErrorMsg('Network error verifying password. Please try again.');
    }
  };

  return (
    <div className="admin-access-denied page-pad container">
      <form className="access-denied-card" onSubmit={handleSubmit} style={{ maxWidth: '420px', width: '100%' }}>
        <Icon name="shield" size={44} />
        <h2>Admin Portal</h2>
        <p>Enter the admin password to view orders and manage the catalog.</p>

        {errorMsg && (
          <div className="auth-error-banner" style={{ width: '100%', textAlign: 'left', marginBottom: '12px' }}>
            {errorMsg}
          </div>
        )}

        <label style={{ width: '100%', textAlign: 'left', display: 'block', marginBottom: '16px' }}>
          <span style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
            Admin Password
          </span>
          <input
            type="password"
            autoFocus
            required
            autoComplete="current-password"
            placeholder="Enter admin password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ width: '100%', padding: '11px 14px', borderRadius: '8px', border: '1px solid #d5cec2' }}
          />
        </label>

        <div className="access-denied-actions" style={{ width: '100%', flexDirection: 'column', gap: '10px' }}>
          <button type="submit" className="button button-dark" disabled={loading} style={{ width: '100%' }}>
            <span>{loading ? 'Checking...' : 'Enter Admin Portal'}</span>
            <Icon name="arrow" size={16} />
          </button>
          <button
            type="button"
            className="button button-soft"
            style={{ width: '100%' }}
            onClick={() => navigate('/')}
          >
            Back to Storefront
          </button>
        </div>
      </form>
    </div>
  );
}
