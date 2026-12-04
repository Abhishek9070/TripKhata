import { mediaUrl } from '../../lib/api'
import { formatDateTime, formatMoney } from '../../lib/formatters'

export default function MemberExpensesPage({ member, expenses, onBack }) {
  const total = expenses.reduce((sum, expense) => sum + expense.personalShare.amount, 0)
  const portions = expenses.reduce((sum, expense) => sum + expense.personalShare.quantity, 0)

  return (
    <section className="personal-page">
      <button className="button button-light personal-back" type="button" onClick={onBack}>← &nbsp;Trip overview</button>
      <header className="personal-heading">
        <span className="eyebrow">PERSONAL KHATA</span>
        <h1>{member.name}&apos;s expenses</h1>
        <p>Only expenses assigned to {member.name} are shown here.</p>
      </header>

      <div className="personal-summary">
        <article>
          <span>YOUR TOTAL</span>
          <strong>{formatMoney(total)}</strong>
        </article>
        <article>
          <span>YOUR PORTIONS</span>
          <strong>{portions}</strong>
        </article>
        <article>
          <span>ENTRIES</span>
          <strong>{expenses.length}</strong>
        </article>
      </div>

      <section className="personal-expense-panel">
        <div className="panel-title">
          <span>{member.name.toUpperCase()}&apos;S EXPENSES</span>
          <span>{expenses.length} {expenses.length === 1 ? 'entry' : 'entries'}</span>
        </div>
        {expenses.length ? (
          <div>
            {expenses.map((expense, index) => {
              const share = expense.personalShare
              return (
                <article className="personal-expense-row" key={expense.id}>
                  <div className="personal-expense-thumb">
                    {expense.imageUrl
                      ? <img src={mediaUrl(expense.imageUrl)} alt="" />
                      : <span>{['🥟', '🍵', '🍲', '🥭'][index % 4]}</span>}
                  </div>
                  <div className="personal-expense-details">
                    <strong>{expense.title}</strong>
                    <span>
                      {share.quantity} {share.quantity === 1 ? 'portion' : 'portions'}
                      {` · regular ${formatMoney(expense.unitPrice)}`}
                      {share.quantity > 1 && ` · extra ${formatMoney(share.extraUnitPrice ?? expense.unitPrice)} each`}
                    </span>
                    <small>
                      {formatDateTime(expense.createdAt)}
                      {expense.latitude != null && (
                        <> &nbsp;·&nbsp; <a href={`https://www.google.com/maps?q=${expense.latitude},${expense.longitude}`} target="_blank" rel="noreferrer">Location ↗</a></>
                      )}
                      {expense.latitude == null && ' · Location not saved'}
                    </small>
                  </div>
                  <strong className="personal-expense-amount">{formatMoney(share.amount)}</strong>
                </article>
              )
            })}
          </div>
        ) : (
          <div className="personal-empty">
            <span>🥟</span>
            <h2>No expenses yet</h2>
            <p>Expenses recorded for {member.name} will appear here.</p>
          </div>
        )}
        <div className="personal-total-line">
          <span>{member.name}&apos;s total</span>
          <strong>{formatMoney(total)}</strong>
        </div>
      </section>
    </section>
  )
}
