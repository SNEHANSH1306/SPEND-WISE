import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Wallet } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { errMsg } from '../api';
import { Alert } from '../components/ui.jsx';

function AuthForm({ mode }) {
  const isSignup = mode === 'signup';
  const { login, signup } = useAuth();
  const navigate = useNavigate();
  const [f, setF] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const validate = () => {
    if (isSignup && f.name.trim().length < 2) return 'Name must be at least 2 characters';
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return 'Enter a valid email address';
    if (f.password.length < 6) return 'Password must be at least 6 characters';
    if (isSignup && f.password !== f.confirm) return 'Passwords do not match';
    return '';
  };

  const submit = async (e) => {
    e.preventDefault();
    const v = validate();
    if (v) return setError(v);
    setError('');
    setBusy(true);
    try {
      if (isSignup) await signup({ name: f.name.trim(), email: f.email.trim(), password: f.password });
      else await login({ email: f.email.trim(), password: f.password });
      navigate('/');
    } catch (err) {
      setError(errMsg(err));
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo"><Wallet size={30} /></div>
        <h1>{isSignup ? 'Create your account' : 'Welcome back'}</h1>
        <p className="muted">{isSignup ? 'Start tracking your money in minutes' : 'Log in to manage your finances'}</p>
        <form onSubmit={submit} noValidate>
          <Alert>{error}</Alert>
          {isSignup && (
            <label className="field">Full name
              <input className="input" value={f.name} onChange={set('name')} placeholder="Your name" autoComplete="name" />
            </label>
          )}
          <label className="field">Email
            <input className="input" type="email" value={f.email} onChange={set('email')} placeholder="you@example.com" autoComplete="email" />
          </label>
          <label className="field">Password
            <input className="input" type="password" value={f.password} onChange={set('password')} placeholder="At least 6 characters" autoComplete={isSignup ? 'new-password' : 'current-password'} />
          </label>
          {isSignup && (
            <label className="field">Confirm password
              <input className="input" type="password" value={f.confirm} onChange={set('confirm')} placeholder="Repeat password" autoComplete="new-password" />
            </label>
          )}
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Please wait...' : isSignup ? 'Sign up' : 'Log in'}</button>
        </form>
        <p className="auth-switch">
          {isSignup ? 'Already have an account? ' : "Don't have an account? "}
          <Link to={isSignup ? '/login' : '/signup'}>{isSignup ? 'Log in' : 'Sign up'}</Link>
        </p>
      </div>
    </div>
  );
}

export const Login = () => <AuthForm mode="login" />;
export const Signup = () => <AuthForm mode="signup" />;
