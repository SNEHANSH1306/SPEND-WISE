import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, TrendingUp, TrendingDown, Wallet, PiggyBank, AlertTriangle } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import api, { errMsg } from '../api';
import { useAuth } from '../context/AuthContext.jsx';
import { fmt, COLORS, currentMonth, monthLabel } from '../utils';
import { Alert, Empty, Loader, MonthInput, Progress } from '../components/ui.jsx';
import TransactionModal from '../components/TransactionModal.jsx';
import TxnRow from '../components/TxnRow.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const cur = user.currency;
  const [month, setMonth] = useState(currentMonth());
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);

  const load = useCallback(() => {
    api.get('/analytics/summary', { params: { month } })
      .then((r) => { setData(r.data); setError(''); })
      .catch((e) => setError(errMsg(e)));
  }, [month]);

  useEffect(() => { setData(null); load(); }, [load]);

  if (error) return <Alert>{error}</Alert>;
  if (!data) return <Loader />;

  const { totals, previous, byCategory, daily, trend, budget, recent } = data;
  const change = previous.expense > 0 ? Math.round(((totals.expense - previous.expense) / previous.expense) * 100) : null;
  const pct = budget.overall > 0 ? Math.round((budget.spent / budget.overall) * 100) : 0;
  const overCats = budget.categories.filter((c) => c.spent > c.limit);
  const tip = (v) => fmt(v, cur);
  const hasData = totals.income > 0 || totals.expense > 0;

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Hello, {user.name.split(' ')[0]} 👋</h2>
          <p className="muted">Overview for {monthLabel(month, true)}</p>
        </div>
        <div className="head-actions">
          <MonthInput value={month} onChange={setMonth} />
          <button className="btn btn-primary" onClick={() => setAdding(true)}><Plus size={18} /> <span>Add</span></button>
        </div>
      </div>

      {budget.overall > 0 && pct >= 80 && (
        <div className={`alert ${pct >= 100 ? 'alert-error' : 'alert-warn'}`}>
          <AlertTriangle size={18} />
          {pct >= 100
            ? `You have exceeded your monthly budget by ${tip(budget.spent - budget.overall)}.`
            : `You have used ${pct}% of your monthly budget. Only ${tip(budget.overall - budget.spent)} left.`}
        </div>
      )}
      {overCats.length > 0 && (
        <div className="alert alert-warn"><AlertTriangle size={18} /> Over category budget: {overCats.map((c) => c.category).join(', ')}</div>
      )}

      <div className="grid-4">
        <div className="card stat"><div className="stat-icon green"><TrendingUp /></div><div><span className="muted">Income</span><h3>{tip(totals.income)}</h3></div></div>
        <div className="card stat"><div className="stat-icon red"><TrendingDown /></div><div><span className="muted">Expenses</span><h3>{tip(totals.expense)}</h3>
          {change !== null && <small className={change > 0 ? 'neg' : 'pos'}>{change > 0 ? '▲' : '▼'} {Math.abs(change)}% vs {monthLabel(previous.month)}</small>}</div></div>
        <div className="card stat"><div className="stat-icon blue"><Wallet /></div><div><span className="muted">Balance</span><h3 className={totals.balance < 0 ? 'neg' : ''}>{tip(totals.balance)}</h3></div></div>
        <div className="card stat"><div className="stat-icon amber"><PiggyBank /></div><div><span className="muted">Savings rate</span><h3>{totals.savingsRate}%</h3></div></div>
      </div>

      {budget.overall > 0 && (
        <div className="card">
          <div className="between"><strong>Monthly budget</strong><span className="muted">{tip(budget.spent)} / {tip(budget.overall)} ({pct}%)</span></div>
          <Progress spent={budget.spent} limit={budget.overall} />
        </div>
      )}

      {!hasData ? (
        <div className="card"><Empty>No transactions in {monthLabel(month, true)} yet. Tap <b>Add</b> to record your first one.</Empty></div>
      ) : (
        <>
          <div className="grid-2">
            <div className="card">
              <h3>Spending by category</h3>
              {byCategory.length === 0 ? <Empty>No expenses this month</Empty> : (
                <div className="chart">
                  <ResponsiveContainer width="100%" height={280}>
                    <PieChart>
                      <Pie data={byCategory} dataKey="total" nameKey="category" innerRadius={55} outerRadius={95} paddingAngle={2}>
                        {byCategory.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={tip} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
            <div className="card">
              <h3>Daily spending in {monthLabel(month)}</h3>
              <div className="chart">
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={daily} margin={{ left: -10, right: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="day" interval="preserveStartEnd" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={tip} labelFormatter={(d) => `Day ${d}`} />
                    <Bar dataKey="expense" name="Expense" fill="#ef4444" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="card">
            <h3>Income vs expenses (last 6 months)</h3>
            <div className="chart">
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={trend.map((t) => ({ ...t, label: monthLabel(t.month) }))} margin={{ left: -10, right: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={tip} />
                  <Legend />
                  <Bar dataKey="income" name="Income" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expense" name="Expense" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}

      <div className="card">
        <div className="between"><h3>Recent transactions</h3><Link to="/transactions">View all</Link></div>
        {recent.length === 0 ? <Empty>Nothing here yet</Empty> : recent.map((t) => <TxnRow key={t._id} t={t} currency={cur} />)}
      </div>

      {adding && <TransactionModal onClose={() => setAdding(false)} onSaved={() => { setAdding(false); load(); }} />}
    </>
  );
}
