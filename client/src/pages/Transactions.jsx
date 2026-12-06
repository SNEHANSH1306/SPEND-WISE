import { useCallback, useEffect, useState } from 'react';
import { Plus, Download, Search } from 'lucide-react';
import api, { errMsg } from '../api';
import { useAuth } from '../context/AuthContext.jsx';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, downloadBlob, fmt } from '../utils';
import { Alert, Empty, Loader, MonthInput } from '../components/ui.jsx';
import TransactionModal from '../components/TransactionModal.jsx';
import TxnRow from '../components/TxnRow.jsx';

const ALL_CATS = [...new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES])];

export default function Transactions() {
  const { user } = useAuth();
  const [filters, setFilters] = useState({ search: '', type: '', category: '', month: '' });
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null); // null | 'new' | txn object

  // debounce the search box
  useEffect(() => {
    const t = setTimeout(() => { setFilters((f) => ({ ...f, search })); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const params = useCallback(() => {
    const p = { ...filters };
    Object.keys(p).forEach((k) => !p[k] && delete p[k]);
    return p;
  }, [filters]);

  const load = useCallback(() => {
    api.get('/transactions', { params: { ...params(), page, limit: 10 } })
      .then((r) => { setData(r.data); setError(''); })
      .catch((e) => setError(errMsg(e)));
  }, [params, page]);

  useEffect(() => { load(); }, [load]);

  const setFilter = (k, v) => { setFilters((f) => ({ ...f, [k]: v })); setPage(1); };

  const remove = async (t) => {
    if (!window.confirm(`Delete "${t.description}"?`)) return;
    try { await api.delete(`/transactions/${t._id}`); load(); } catch (e) { setError(errMsg(e)); }
  };

  const exportCsv = async () => {
    try {
      const r = await api.get('/transactions/export', { params: params(), responseType: 'blob' });
      downloadBlob(r.data, 'transactions.csv');
    } catch (e) { setError(errMsg(e)); }
  };

  return (
    <>
      <div className="page-head">
        <div><h2>Transactions</h2><p className="muted">{data ? `${data.total} record${data.total === 1 ? '' : 's'}` : ''}</p></div>
        <div className="head-actions">
          <button className="btn btn-ghost" onClick={exportCsv}><Download size={17} /> <span>CSV</span></button>
          <button className="btn btn-primary" onClick={() => setModal('new')}><Plus size={18} /> <span>Add</span></button>
        </div>
      </div>

      <div className="card filters">
        <div className="search-box"><Search size={17} /><input className="input" placeholder="Search description..." value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <select className="input" value={filters.type} onChange={(e) => setFilter('type', e.target.value)}>
          <option value="">All types</option><option value="income">Income</option><option value="expense">Expense</option>
        </select>
        <select className="input" value={filters.category} onChange={(e) => setFilter('category', e.target.value)}>
          <option value="">All categories</option>{ALL_CATS.map((c) => <option key={c}>{c}</option>)}
        </select>
        <div className="month-filter">
          <input type="month" className="input" value={filters.month} onChange={(e) => setFilter('month', e.target.value)} />
          {filters.month && <button className="btn btn-ghost" onClick={() => setFilter('month', '')}>Clear</button>}
        </div>
      </div>

      <Alert>{error}</Alert>
      <div className="card">
        {!data ? <Loader /> : data.items.length === 0 ? <Empty>No transactions found. Try changing filters or add a new one.</Empty> :
          data.items.map((t) => <TxnRow key={t._id} t={t} currency={user.currency} onEdit={setModal} onDelete={remove} />)}
      </div>

      {data && data.pages > 1 && (
        <div className="pager">
          <button className="btn btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {data.page} of {data.pages}</span>
          <button className="btn btn-ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}

      {modal && (
        <TransactionModal txn={modal === 'new' ? null : modal} onClose={() => setModal(null)}
          onSaved={() => { setModal(null); load(); }} />
      )}
    </>
  );
}
