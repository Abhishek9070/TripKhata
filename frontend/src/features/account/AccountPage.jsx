import { useApp } from '../../contexts/AppContext'
import { getInitials } from '../../lib/formatters'

export default function AccountPage({ onBack }) {
  const { busy, notice, saveProfile, signOut, user } = useApp()

  return (
    <section className="account-page">
      {onBack && (
        <button className="button button-light account-back" type="button" onClick={onBack}>
          ← &nbsp;Back
        </button>
      )}
      <header className="account-heading">
        <span className="eyebrow">YOUR ACCOUNT</span>
        <h1>Account details</h1>
        <p>Update your profile and manage your TripKhata session.</p>
      </header>
      <section className="account-card">
        <div className="account-identity">
          <span className="avatar">{getInitials(user?.name)}</span>
          <div><strong>{user?.name}</strong><span>{user?.email}</span></div>
        </div>
        <form className="stack-form account-form" onSubmit={saveProfile}>
          <label>
            Your name
            <input name="name" defaultValue={user?.name || ''} required minLength="2" maxLength="60" autoComplete="name" />
          </label>
          <label>
            Email address
            <input name="email" type="email" defaultValue={user?.email || ''} required maxLength="254" autoComplete="email" />
          </label>
          {notice && <p className="account-notice" role="status">{notice}</p>}
          <button className="button button-dark full-button" type="submit" disabled={busy}>
            {busy ? 'Saving…' : 'Save profile'} <span>↗</span>
          </button>
        </form>
        <div className="account-signout">
          <div><strong>Sign out</strong><span>End your session on this device.</span></div>
          <button className="button account-signout-button" type="button" onClick={signOut}>Log out</button>
        </div>
      </section>
    </section>
  )
}
