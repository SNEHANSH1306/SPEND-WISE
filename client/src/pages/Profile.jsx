import { useState } from 'react';
import api, { errMsg } from '../api';
import { useAuth } from '../context/AuthContext.jsx';
import { CURRENCIES } from '../utils';
import { Alert } from '../components/ui.jsx';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user.name);
  const [currency, setCurrency] = useState(user.currency);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const save = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) return setMsg({ type: 'error', text: 'Name must be at least 2 characters' });
    try {
      const { data } = await api.put('/auth/me', { name: name.trim(), currency });
      setUser(data.user);
      setMsg({ type: 'success', text: 'Profile updated' });
    } catch (err) { setMsg({ type: 'error', text: errMsg(err) }); }
  };

  return (
    <>
      <div className="page-head"><div><h2>Profile</h2><p className="muted">Manage your account</p></div></div>
      <form className="card narrow" onSubmit={save}>
        <Alert type={msg.type}>{msg.text}</Alert>
        <label className="field">Email<input className="input" value={user.email} disabled /></label>
        <label className="field">Name<input className="input" value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="field">Currency
          <select className="input" value={currency} onChange={(e) => setCurrency(e.target.value)}>
            {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <button className="btn btn-primary">Save changes</button>
      </form>
    </>
  );
}
