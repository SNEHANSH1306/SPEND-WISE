import { Pencil, Trash2 } from 'lucide-react';
import { fmt, shortDate } from '../utils';

export default function TxnRow({ t, currency, onEdit, onDelete }) {
  return (
    <div className="txn">
      <div className={`txn-icon ${t.type}`}>{t.category[0]}</div>
      <div className="txn-info">
        <strong>{t.description}</strong>
        <span className="muted">{t.category} · {shortDate(t.date)}</span>
      </div>
      <div className="txn-right">
        <div className={`txn-amount ${t.type}`}>{t.type === 'income' ? '+' : '-'}{fmt(t.amount, currency)}</div>
        {onEdit && (
          <div className="txn-actions">
            <button className="icon-btn" onClick={() => onEdit(t)} aria-label="Edit"><Pencil size={16} /></button>
            <button className="icon-btn danger" onClick={() => onDelete(t)} aria-label="Delete"><Trash2 size={16} /></button>
          </div>
        )}
      </div>
    </div>
  );
}
