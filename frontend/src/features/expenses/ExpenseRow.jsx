import { useState } from 'react'
import { formatDateTime, formatMoney } from '../../lib/formatters'
import { mediaUrl } from '../../lib/api'

export default function ExpenseRow({ expense, userId, index, onEdit, onDelete }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const canManage = expense.createdBy != null && userId != null && String(expense.createdBy) === String(userId)

  return (
    <article className="expense-row">
      <div className="expense-thumb">
        {expense.imageUrl ? <img src={mediaUrl(expense.imageUrl)} alt="" /> : <span>{['🥟', '🍵', '🍲', '🥭'][index % 4]}</span>}
        <span className="thumb-count">{expense.totalQuantity}×</span>
      </div>
      <div className="expense-description">
        <strong>{expense.title}</strong>
        <span>{expense.shares.filter((share) => share.quantity > 0).map((share) => (
          `${share.name}${share.quantity > 1 ? ` ×${share.quantity} (extra ${formatMoney(share.extraUnitPrice ?? expense.extraUnitPrice ?? expense.unitPrice)} each)` : ''}`
        )).join(' · ')}</span>
        <small>
          {formatDateTime(expense.createdAt)}
          {expense.latitude != null && <> &nbsp;·&nbsp; <a href={`https://www.google.com/maps?q=${expense.latitude},${expense.longitude}`} target="_blank" rel="noreferrer">View location ↗</a></>}
        </small>
      </div>
      <div className="expense-price">
        <strong>{formatMoney(expense.total)}</strong>
        <span>{formatMoney(expense.unitPrice)} / regular</span>
      </div>
      <div className="expense-menu-wrap">
        {canManage && (
          <>
            <button className="more-button" onClick={() => setMenuOpen((open) => !open)} aria-label={`Options for ${expense.title}`}>···</button>
            {menuOpen && (
              <div className="expense-menu">
                <button onClick={() => { setMenuOpen(false); onEdit() }}>Edit portions</button>
                <button className="delete-action" onClick={() => { setMenuOpen(false); onDelete() }}>Remove item</button>
              </div>
            )}
          </>
        )}
      </div>
    </article>
  )
}
