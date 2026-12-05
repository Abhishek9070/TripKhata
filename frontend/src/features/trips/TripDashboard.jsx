import { useState } from 'react'
import ExpenseDialog from '../expenses/ExpenseDialog'
import ExpenseRow from '../expenses/ExpenseRow'
import FormDialog from '../../components/shared/FormDialog'
import MemberExpensesPage from './MemberExpensesPage'
import AccountPage from '../account/AccountPage'
import { useApp } from '../../contexts/AppContext'
import { mediaUrl } from '../../lib/api'
import { avatarColors, formatMoney, getInitials } from '../../lib/formatters'

const sections = [
  { id: 'overview', label: 'Overview', icon: '⌂' },
  { id: 'expenses', label: 'Expenses', icon: '▤' },
  { id: 'people', label: 'People', icon: '♧' },
  { id: 'account', label: 'Account', icon: '◎' },
]

export default function TripDashboard() {
  const {
    addMember,
    busy,
    copyInvite,
    createTrip,
    deleteExpense,
    deleteTrip,
    dialog,
    dismissNotice,
    joinTrip,
    locationPermission,
    notice,
    renameTrip,
    saveExpense,
    selectTrip,
    setDialog,
    trips,
    trip,
    user,
  } = useApp()
  const [section, setSection] = useState('overview')
  const [viewingMemberId, setViewingMemberId] = useState(null)
  const members = trip.members || []
  const expenses = trip.expenses || []
  const viewingMember = members.find((member) => String(member.id) === String(viewingMemberId))
  const personalExpenses = viewingMember
    ? expenses.flatMap((expense) => {
      const share = expense.shares.find((item) => String(item.memberId) === String(viewingMember.id))
      return share?.quantity > 0 ? [{ ...expense, personalShare: share }] : []
    })
    : []
  const totalSpend = expenses.reduce((sum, item) => sum + item.total, 0)
  const totalItems = expenses.reduce((sum, item) => sum + item.totalQuantity, 0)
  const bestBite = expenses.reduce((best, item) => item.total > (best?.total || 0) ? item : best, null)
  const sortedMembers = [...members].sort((a, b) => b.total - a.total)
  const isTripCreator = trip.createdBy != null && String(trip.createdBy) === String(user?.id)
  const editingExpense = dialog.startsWith('edit-')
    ? expenses.find((item) => item.id === Number(dialog.slice(5)))
    : null

  function navigateToSection(nextSection) {
    setSection(nextSection)
    if (nextSection !== 'people') setViewingMemberId(null)
  }

  async function changeTrip(tripId) {
    setViewingMemberId(null)
    await selectTrip(tripId)
  }

  function openExpenseDialog() {
    setDialog('expense')
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-lockup"><span className="brand-mark">tk</span><span>tripkhata</span></div>
          <div className="side-label">YOUR TRIPS <button aria-label="Create a trip" onClick={() => setDialog('create')}>＋</button></div>
        <div className="trip-switcher">
            {trips.map((item) => (
              <button key={item.id} className={`trip-switch ${String(item.id) === String(trip.id) ? 'active' : ''}`} onClick={() => changeTrip(item.id)}>
              <span className="trip-glyph">✳</span><span>{item.name}</span>{item.id === trip.id && <i />}
            </button>
          ))}
        </div>
          <button className="join-link" onClick={() => setDialog('join')}>＋ &nbsp;Join another trip</button>
          <SectionNavigation section={section} onSelect={navigateToSection} placement="sidebar-navigation" />
        <div className="sidebar-bottom">
          <div className="sidebar-tip"><span>✳ A LITTLE REMINDER</span><p>Good food shared is<br />always money well spent.</p><span className="tip-spark">✳</span></div>
            <button className={`profile-button ${section === 'account' ? 'active' : ''}`} onClick={() => navigateToSection('account')}>
            <span className="avatar">{getInitials(user?.name)}</span>
              <span className="profile-name">{user?.name}<small>Account settings</small></span>
              <span className="profile-menu">⚙</span>
          </button>
        </div>
      </aside>

      <main className="dashboard">
        <header className="topbar">
          <div className="mobile-brand"><span className="brand-mark">tk</span><span>tripkhata</span></div>
            <div className="breadcrumb"><span>Your trips</span><b> / </b><strong>{viewingMember ? `${viewingMember.name}'s expenses` : trip.name}</strong></div>
          <div className="top-actions">
            <span className="live-dot" /> <span className="live-label">SAVED AS YOU GO</span>
              <button className="invite-button" onClick={copyInvite}>Invite friends <span>↗</span></button>
          </div>
        </header>

          <div className="mobile-trip-bar">
            <label className="mobile-trip-select">
              <span>YOUR TRIPS</span>
              <select aria-label="Switch trip" value={String(trip.id)} onChange={(event) => changeTrip(event.target.value)}>
                {trips.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
            <button type="button" className="mobile-trip-action" onClick={() => setDialog('create')} aria-label="Create a trip">＋</button>
            <button type="button" className="mobile-trip-action mobile-join-action" onClick={() => setDialog('join')}>Join</button>
          </div>

        <div className="content">
            {notice && <div className="notice" role="status">{notice}<button onClick={dismissNotice} aria-label="Dismiss">×</button></div>}
            {section === 'account' ? (
              <AccountPage onBack={() => navigateToSection('overview')} />
            ) : section === 'overview' ? (
              <>
              <TripHeading
                trip={trip}
                memberCount={members.length}
                isTripCreator={isTripCreator}
                busy={busy}
                  onEditName={() => setDialog('rename')}
                  onDeleteTrip={deleteTrip}
                  onAddFriend={() => setDialog('member')}
              />
              <TripStats members={members} totalSpend={totalSpend} totalItems={totalItems} />
              <div className="main-grid">
                <ExpensePanel
                    expenses={expenses.slice(0, 4)}
                  user={user}
                  totalSpend={totalSpend}
                    onAddExpense={openExpenseDialog}
                    onEdit={(expenseId) => setDialog(`edit-${expenseId}`)}
                    onDelete={deleteExpense}
                    onViewAll={() => navigateToSection('expenses')}
                />
                <aside className="right-rail">
                  <BestBite expense={bestBite} />
                  <div className="share-note"><span>✳</span><p>Extra kachori?<br /><strong>Set a lower price for extras.</strong></p></div>
                </aside>
              </div>
              <footer className="page-footer">
                <span>MADE FOR THE LITTLE MOMENTS BETWEEN THE BIG ONES.</span>
                <span>✳ &nbsp; YOUR INVITE CODE: <strong>{trip.inviteCode}</strong></span>
              </footer>
            </>
            ) : section === 'expenses' ? (
              <>
                <section className="section-heading tab-heading">
                  <div><span className="eyebrow">THE SHARED KHATA</span><h2>Every expense</h2></div>
                  <button className="button button-dark add-expense" onClick={openExpenseDialog}>＋ &nbsp;Add an expense</button>
                </section>
                <ExpensePanel
                  expenses={expenses}
                  user={user}
                  totalSpend={totalSpend}
                  onAddExpense={openExpenseDialog}
                  onEdit={(expenseId) => setDialog(`edit-${expenseId}`)}
                  onDelete={deleteExpense}
                />
              </>
            ) : viewingMember ? (
              <MemberExpensesPage
                member={viewingMember}
                expenses={personalExpenses}
                onBack={() => setViewingMemberId(null)}
              />
            ) : (
              <>
                <section className="section-heading tab-heading">
                  <div><span className="eyebrow">THE CREW</span><h2>People &amp; totals</h2></div>
                  <button className="button button-light add-person" onClick={() => setDialog('member')}>＋ &nbsp;Add a friend</button>
                </section>
                <MemberPanel
                  members={sortedMembers}
                  user={user}
                  onAddMember={() => setDialog('member')}
                  onViewMember={(member) => setViewingMemberId(member.id)}
                />
              </>
          )}
        </div>
      </main>

        <SectionNavigation section={section} onSelect={navigateToSection} placement="mobile-navigation" />

      {dialog === 'create' && (
          <FormDialog title="Start a new trip" close={() => setDialog('')} onSubmit={createTrip} busy={busy}>
          <label>Trip name<input name="name" placeholder="e.g. Jaipur food crawl" required minLength="2" maxLength="80" autoFocus /></label>
        </FormDialog>
      )}
      {dialog === 'join' && (
          <FormDialog title="Join your crew" close={() => setDialog('')} onSubmit={joinTrip} busy={busy}>
          <label>Your name in this trip<input name="name" placeholder="The name your friends know" required minLength="2" maxLength="60" /></label>
          <label>Invite code<input name="inviteCode" placeholder="e.g. KAC-HORI" required minLength="4" maxLength="16" /></label>
        </FormDialog>
      )}
      {dialog === 'rename' && (
          <FormDialog title="Edit trip name" close={() => setDialog('')} onSubmit={renameTrip} busy={busy} submitLabel="Save name">
          <label>Trip name<input name="name" defaultValue={trip.name} required minLength="2" maxLength="80" autoFocus /></label>
        </FormDialog>
      )}
      {dialog === 'member' && (
          <FormDialog title="Add a friend" close={() => setDialog('')} onSubmit={addMember} busy={busy}>
          <p className="dialog-copy">Add someone to the crew. You can record their portions right away.</p>
          <label>Friend's name<input name="name" placeholder="e.g. Rohan" required minLength="2" maxLength="60" autoFocus /></label>
        </FormDialog>
      )}
      {(dialog === 'expense' || editingExpense) && (
        <ExpenseDialog
          key={editingExpense?.id || 'new-expense'}
          trip={trip}
          expense={editingExpense}
          locationPermission={locationPermission}
          onClose={() => setDialog('')}
          onSubmit={saveExpense}
          busy={busy}
        />
      )}
    </div>
  )
}

function SectionNavigation({ section, onSelect, placement }) {
  return (
    <nav className={`section-navigation ${placement}`} aria-label="Main sections">
      {sections.map((item) => (
        <button
          key={item.id}
          type="button"
          className={section === item.id ? 'active' : ''}
          aria-current={section === item.id ? 'page' : undefined}
          onClick={() => onSelect(item.id)}
        >
          <span className="section-nav-icon" aria-hidden="true">{item.icon}</span>
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  )
}

function TripHeading({ trip, memberCount, isTripCreator, busy, onEditName, onDeleteTrip, onAddFriend }) {
  return (
    <section className="trip-heading">
      <div>
        <div className="eyebrow">THE CREW IS TOGETHER <span className="heading-star">✳</span></div>
        <h1>{trip.name}</h1>
        <p>{memberCount} {memberCount === 1 ? 'person' : 'people'} making memories · Invite code <strong>{trip.inviteCode}</strong></p>
      </div>
      <div className="trip-heading-actions">
        {isTripCreator && (
          <>
            <button className="button button-light trip-manage-button" onClick={onEditName} disabled={busy}>✎ &nbsp;Edit name</button>
            <button className="button trip-delete-button" onClick={onDeleteTrip} disabled={busy}>Delete trip</button>
          </>
        )}
        <button className="button button-light add-person" onClick={onAddFriend}>＋ &nbsp;Add a friend</button>
      </div>
    </section>
  )
}

function TripStats({ members, totalSpend, totalItems }) {
  return (
    <section className="stats-grid">
      <article className="stat-card spend-card">
        <div className="stat-heading"><span>THE SHARED TAB</span><span className="stat-icon">₹</span></div>
        <strong>{formatMoney(totalSpend)}</strong><p>All the good stuff, together</p><div className="stat-decoration">✳</div>
      </article>
      <article className="stat-card">
        <div className="stat-heading"><span>BITES & SIPS</span><span className="stat-icon pale">⌁</span></div>
        <strong>{totalItems}<small> portions</small></strong><p>And not one bite forgotten</p>
      </article>
      <article className="stat-card">
        <div className="stat-heading"><span>THE CREW</span><span className="stat-icon pale">♡</span></div>
        <strong>{members.length}<small> {members.length === 1 ? 'friend' : 'friends'}</small></strong>
        <div className="avatar-stack">
          {members.slice(0, 5).map((member, index) => (
            <span key={member.id} className="avatar" style={{ backgroundColor: avatarColors[index % avatarColors.length] }} title={member.name}>{getInitials(member.name)}</span>
          ))}
          {members.length > 5 && <span className="avatar extra-avatar">+{members.length - 5}</span>}
        </div>
      </article>
    </section>
  )
}

function ExpensePanel({ expenses, user, totalSpend, onAddExpense, onEdit, onDelete, onViewAll }) {
  return (
    <section className="expense-panel">
      <div className="panel-title">
        <span>{onViewAll ? 'RECENT BITES' : 'ALL EXPENSES'}</span>
        <div className="expense-panel-actions">
          <span>{expenses.length} {expenses.length === 1 ? 'entry' : 'entries'}</span>
          {onViewAll && <button type="button" className="section-link" onClick={onViewAll}>See all ↗</button>}
        </div>
      </div>
      {expenses.length ? (
        <div className="expense-list">
          {expenses.map((expense, index) => (
            <ExpenseRow key={expense.id} expense={expense} userId={user?.id} index={index} onEdit={() => onEdit(expense.id)} onDelete={() => onDelete(expense)} />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <span className="empty-illustration">🥟</span><h3>The first bite is waiting.</h3>
          <p>Add a food or drink to start your shared khata.</p>
          <button className="button button-light" onClick={onAddExpense}>Add the first expense <span>↗</span></button>
        </div>
      )}
      <div className="receipt-footer">
        <span>✳ &nbsp; GOOD FOOD. GOOD COMPANY. GOOD RECORDS.</span><span>Trip total <strong>{formatMoney(totalSpend)}</strong></span>
      </div>
    </section>
  )
}

function MemberPanel({ members, user, onAddMember, onViewMember }) {
  return (
    <section className="members-panel">
      <div className="panel-title"><span>WHO HAD WHAT</span><button onClick={onAddMember} aria-label="Add a friend">＋</button></div>
      <div className="member-list">
        {members.map((member, index) => (
          <button className="member-row" key={member.id} type="button" onClick={() => onViewMember(member)} aria-label={`View ${member.name}'s expenses`}>
            <span className="avatar" style={{ backgroundColor: avatarColors[index % avatarColors.length] }}>{getInitials(member.name)}</span>
            <span className="member-info">
              <strong>{member.name}{member.userId === user?.id && <small>YOU</small>}</strong>
              <span>{member.portions} {member.portions === 1 ? 'portion' : 'portions'}</span>
            </span>
            <strong className="member-total">{formatMoney(member.total)}</strong>
            <span className="member-open" aria-hidden="true">↗</span>
          </button>
        ))}
      </div>
      <div className="panel-foot">Everyone can edit portions as you go.</div>
    </section>
  )
}

function BestBite({ expense }) {
  return (
    <section className="best-bite">
      <span className="eyebrow">THE CROWD FAVOURITE</span>
      {expense ? (
        <>
          <div className="best-image">{expense.imageUrl ? <img src={mediaUrl(expense.imageUrl)} alt={expense.title} /> : <span>🥘</span>}<span className="best-heart">♡</span></div>
          <div className="best-info"><strong>{expense.title}</strong><span>{expense.totalQuantity} portions shared</span></div>
        </>
      ) : (
        <div className="best-empty"><span>♡</span><p>Your favourite bite will<br />show up here.</p></div>
      )}
    </section>
  )
}
