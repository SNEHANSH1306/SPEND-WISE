export const Loader = ({ full }) => (
  <div className={full ? 'loader-full' : 'loader-inline'}><div className="spinner" /></div>
);

export const Alert = ({ children, type = 'error' }) =>
  children ? <div className={`alert alert-${type}`}>{children}</div> : null;

export const Empty = ({ children }) => <div className="empty">{children}</div>;

export function Progress({ spent, limit }) {
  const pct = limit > 0 ? (spent / limit) * 100 : 0;
  const color = pct >= 100 ? 'var(--red)' : pct >= 80 ? 'var(--amber)' : 'var(--green)';
  return (
    <div className="progress">
      <div style={{ width: `${Math.min(pct, 100)}%`, background: color }} />
    </div>
  );
}

export const MonthInput = ({ value, onChange }) => (
  <input type="month" className="input month-input" value={value} onChange={(e) => e.target.value && onChange(e.target.value)} />
);
