import { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import api, { errMsg } from '../api';
import { useAuth } from '../context/AuthContext.jsx';
import { downloadBlob, fmt, monthLabel } from '../utils';
import { Alert, Loader } from '../components/ui.jsx';

export default function Reports() {
  const { user } = useAuth();
  const cur = user.currency;
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setData(null);
    api.get('/analytics/yearly', { params: { year } })
      .then((r) => { setData(r.data); setError(''); })
      .catch((e) => setError(errMsg(e)));
  }, [year]);

  const exportCsv = async () => {
    try {
      const r = await api.get('/transactions/export', { params: { from: `${year}-01-01`, to: `${year}-12-31` }, responseType: 'blob' });
      downloadBlob(r.data, `transactions-${year}.csv`);
    } catch (e) { setError(errMsg(e)); }
  };

  const years = Array.from({ length: 5 }, (_, i) => thisYear - i);
  const totalExp = data?.totals.expense || 0;

  return (
    <>
      <div className="page-head">
        <div><h2>Reports</h2><p className="muted">Yearly financial summary</p></div>
        <div className="head-actions no-print">
          <select className="input" value={year} onChange={(e) => setYear(Number(e.target.value))}>{years.map((y) => <option key={y}>{y}</option>)}</select>
          <button className="btn btn-ghost" onClick={exportCsv}><Download size={17} /> <span>CSV</span></button>
          <button className="btn btn-ghost" onClick={() => window.print()}><Printer size={17} /> <span>Print</span></button>
        </div>
      </div>
      <Alert>{error}</Alert>
      {!data ? <Loader /> : (
        <>
          <div className="grid-4 three">
            <div className="card"><span className="muted">Total income</span><h3 className="pos">{fmt(data.totals.income, cur)}</h3></div>
            <div className="card"><span className="muted">Total expenses</span><h3 className="neg">{fmt(data.totals.expense, cur)}</h3></div>
            <div className="card"><span className="muted">Net savings</span><h3 className={data.totals.savings < 0 ? 'neg' : ''}>{fmt(data.totals.savings, cur)}</h3></div>
          </div>

          <div className="card">
            <h3>Monthly overview {year}</h3>
            <div className="chart">
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={data.months.map((m) => ({ ...m, label: monthLabel(m.month).split(' ')[0] }))} margin={{ left: -10, right: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => fmt(v, cur)} /><Legend />
                  <Bar dataKey="income" name="Income" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expense" name="Expense" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <h3>Month by month</h3>
              <div className="table-wrap"><table>
                <thead><tr><th>Month</th><th>Income</th><th>Expense</th><th>Savings</th></tr></thead>
                <tbody>{data.months.map((m) => (
                  <tr key={m.month}><td>{monthLabel(m.month)}</td><td>{fmt(m.income, cur)}</td><td>{fmt(m.expense, cur)}</td>
                    <td className={m.savings < 0 ? 'neg' : 'pos'}>{fmt(m.savings, cur)}</td></tr>))}</tbody>
              </table></div>
            </div>
            <div className="card">
              <h3>Expenses by category</h3>
              {data.categories.length === 0 ? <p className="muted">No expenses recorded for {year}.</p> : (
                <div className="table-wrap"><table>
                  <thead><tr><th>Category</th><th>Total</th><th>Share</th></tr></thead>
                  <tbody>{data.categories.map((c) => (
                    <tr key={c.category}><td>{c.category}</td><td>{fmt(c.total, cur)}</td><td>{Math.round((c.total / totalExp) * 100)}%</td></tr>))}</tbody>
                </table></div>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
}
