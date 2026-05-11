import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '../state/AuthContext';

const ROLE_OPTIONS = [
  { value: 'delivery_person', label: 'Delivery Person' },
  { value: 'service_operator', label: 'Service Operator' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState('delivery_person');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login({
        role,
        employee_id: identifier,
        password,
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-card__header">
          <p className="eyebrow">OpenTrade Field Ops</p>
          <h1>Operator Sign In</h1>
          <p className="subtitle">Secure access for delivery and service staff.</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {error ? <div className="alert alert-error">{error}</div> : null}

          <div className="field">
            <label>Role</label>
            <div className="segmented">
              {ROLE_OPTIONS.map((option) => (
                <button
                  type="button"
                  key={option.value}
                  className={role === option.value ? 'segment active' : 'segment'}
                  onClick={() => setRole(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label>Employee ID or Email</label>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Enter employee ID or email"
              required
            />
          </div>

          <div className="field">
            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
