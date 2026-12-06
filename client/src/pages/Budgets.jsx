import { useCallback, useEffect, useState } from 'react';
import { Trash2, Copy } from 'lucide-react';
import api, { errMsg } from '../api';
import { useAuth } from '../context/AuthContext.jsx';
import { EXPENSE_CATEGORIES, currentMonth, fmt, monthLabel } from '../utils';
import { Alert, Loader, MonthInput, Progress } from '../components/ui.jsx';

const prevMonth = (m) => {
  const [y, mo] = m.split('-').map(Number);
  const d = new Date(y, mo - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

export default function Budgets() {
  const { user } = useAuth();
  const cur = user.currency;
  const [month, setMonth] = useState(currentMonth());
  const [overall, setOverall] = useState('');
  const [cats, setCats] = useState([]);
  const [spent, setSpent] = useState({ total: 0, by: {} });
  const [newCat, setNewCat] = useState({ category: '', limit: '' });
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [b, s] = await Promise.all([
        api.get(`/budgets/${month}`),
        api.get('/analytics/summary', { params: { month } }),
      ]);
      setOverall(b.data.overall || '');
      setCats(b.data.categories);
      setSpent({ total: s.data.totals.expense, by: Object.fromEntries(s.data.byCategory.map((c) => [c.category, c.total])) });
      setMsg({ type: '', text: '' });
    } catch (e) { setMsg({ type: 'error', text: errMsg(e) }); }
    setLoading(false);
  }, [month]);

  useEffect(() => { load(); }, [load]);

  const addCat = () => {
    if (!newCat.category) return setMsg({ type: 'error', text: 'Select a category' });
    if (!(Number(newCat.limit) >= 1)) return setMsg({ type: 'error', text: 'Enter a limit of at least 1' });
    if (cats.some((c) => c.category === newCat.category)) return setMsg({ type: 'error', text: 'Category already added' });
    setCats([...cats, { category: newCat.category, limit: Number(newCat.limit) }]);
    setNewCat({ category: '', limit: '' });
    setMsg({ type: '', text: '' });
  };

  const save = async () => {
    if (overall !== '' && Number(overall) < 0) return setMsg({ type: 'error', text: 'Budget cannot be negative' });
    try {
      await api.put(`/budgets/${month}`, { overall: Number(overall) || 0, categories: cats });
      setMsg({ type: 'success', text: 'Budget saved successfully' });
    } catch (e) { setMsg({ type: 'error', text: errMsg(e) }); }
  };

  const copyPrev = async () => {
    try {
      const { data } = await api.get(`/budgets/${prevMonth(month)}`);
      if (!data.overall && data.categories.length === 0) return setMsg({ type: 'error', text: 'No budget found for the previous month' });
      setOverall(data.overall || '');
      setCats(data.categories);
      setMsg({ type: 'success', text: 'Copied. Press Save to keep it.' });
    } catch (e) { setMsg({ type: 'error', text: errMsg(e) }); }
  };

  return (
    <>
      <div className="page-head">
        <div><h2>Budgets</h2><p className="muted">Plan your spending for {monthLabel(month, true)}</p></div>
        <div className="head-actions"><MonthInput value={month} onChange={setMonth} /></div>
      </div>
      <Alert type={msg.type}>{msg.text}</Alert>
      {loading ? <Loader /> : (
        <>
          <div className="card">
            <h3>Overall monthly budget</h3>
            <div className="inline-form">
              <input className="input" type="number" min="0" placeholder="e.g. 30000" value={overall} onChange={(e) => setOverall(e.target.value)} />
            </div>
            {Number(overall) > 0 && (
              <>
                <div className="between small"><span>Spent {fmt(spent.total, cur)}</span><span>of {fmt(overall, cur)}</span></div>
                <Progress spent={spent.total} limit={Number(overall)} />
              </>
            )}
          </div>

          <div className="card">
            <h3>Category budgets</h3>
            <div className="inline-form">
              <select className="input" value={newCat.category} onChange={(e) => setNewCat({ ...newCat, category: e.target.value })}>
                <option value="">Category</option>{EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
              <input className="input" type="number" min="1" placeholder="Limit" value={newCat.limit} onChange={(e) => setNewCat({ ...newCat, limit: e.target.value })} />
              <button className="btn btn-ghost" onClick={addCat}>Add</button>
            </div>
            {cats.length === 0 && <p className="muted">No category budgets yet.</p>}
            {cats.map((c) => {
              const s = spent.by[c.category] || 0;
              return (
                <div key={c.category} className="budget-row">
                  <div className="between">
                    <strong>{c.category}</strong>
                    <span className={s > c.limit ? 'neg' : 'muted'}>{fmt(s, cur)} / {fmt(c.limit, cur)}
                      <button className="icon-btn danger" onClick={() => setCats(cats.filter((x) => x.category !== c.category))} aria-label="Remove"><Trash2 size={15} /></button>
                    </span>
                  </div>
                  <Progress spent={s} limit={c.limit} />
                </div>
              );
            })}
          </div>
          <div className="head-actions">
            <button className="btn btn-primary" onClick={save}>Save budget</button>
            <button className="btn btn-ghost" onClick={copyPrev}><Copy size={16} /> Copy last month</button>
          </div>
        </>
      )}
    </>
  );
}
