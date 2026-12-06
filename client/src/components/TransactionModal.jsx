import { useState } from 'react';
import { X } from 'lucide-react';
import api, { errMsg } from '../api';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, today } from '../utils';
import { Alert } from './ui.jsx';

export default function TransactionModal({ txn, onClose, onSaved }) {
  const [f, setF] = useState({
    type: txn?.type || 'expense',
    amount: txn?.amount ?? '',
    category: txn?.category || '',
    description: txn?.description || '',
    date: txn ? txn.date.slice(0, 10) : today(),
    note: txn?.note || '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const cats = f.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!(Number(f.amount) > 0)) return setError('Enter an amount greater than 0');
    if (!f.category) return setError('Please select a category');
    if (!f.description.trim()) return setError('Please enter a description');
    if (!f.date) return setError('Please select a date');
    setError('');
    setSaving(true);
    try {
      const body = { ...f, amount: Number(f.amount), description: f.description.trim() };
      if (txn) await api.put(`/transactions/${txn._id}`, body);
      else await api.post('/transactions', body);
      onSaved();
    } catch (err) {
      setError(errMsg(err));
      setSaving(false);
    }
  };

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal" onSubmit={submit} noValidate>
        <div className="modal-head">
          <h3>{txn ? 'Edit transaction' : 'Add transaction'}</h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X size={20} /></button>
        </div>
        <div className="segmented">
          {['expense', 'income'].map((t) => (
            <button type="button" key={t} className={f.type === t ? `active ${t}` : ''}
              onClick={() => setF({ ...f, type: t, category: '' })}>
              {t === 'expense' ? 'Expense' : 'Income'}
            </button>
          ))}
        </div>
        <Alert>{error}</Alert>
        <div className="form-row">
          <label className="field">Amount
            <input className="input" type="number" inputMode="decimal" step="0.01" min="0" value={f.amount} onChange={set('amount')} placeholder="0.00" autoFocus />
          </label>
          <label className="field">Date
            <input className="input" type="date" value={f.date} onChange={set('date')} />
          </label>
        </div>
        <label className="field">Category
          <select className="input" value={f.category} onChange={set('category')}>
            <option value="">Select category</option>
            {cats.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label className="field">Description
          <input className="input" maxLength={100} value={f.description} onChange={set('description')} placeholder="e.g. Lunch with friends" />
        </label>
        <label className="field">Note (optional)
          <textarea className="input" rows={2} maxLength={300} value={f.note} onChange={set('note')} />
        </label>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : txn ? 'Update' : 'Add'}</button>
        </div>
      </form>
    </div>
  );
}
