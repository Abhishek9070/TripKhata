import { useState } from 'react'
import FormDialog from '../../components/shared/FormDialog'
import { getInitials } from '../../lib/formatters'
import AccountPage from '../account/AccountPage'
import { useApp } from '../../contexts/AppContext'

export default function WelcomePage() {
  const { busy, createTrip, dialog, joinTrip, notice, setDialog, user } = useApp()
  const [accountOpen, setAccountOpen] = useState(false)

  return (
    <main className="welcome-page">
      <header className="topbar">
        <div className="brand-lockup"><span className="brand-mark">tk</span><span>tripkhata</span></div>
        <button className="user-chip" onClick={() => setAccountOpen((open) => !open)}>
          <span className="avatar">{getInitials(user?.name)}</span>{user?.name}<span className="sign-out">Account</span>
        </button>
      </header>
      {accountOpen ? (
        <AccountPage onBack={() => setAccountOpen(false)} />
      ) : (
        <section className="welcome-card">
          <span className="eyebrow">LET'S GET THE CREW TOGETHER</span>
          <h1>Every great trip<br />starts <span>around a table.</span></h1>
          <p>Create a shared khata for your group, or join one with an invite code.</p>
          <div className="welcome-actions">
            <button className="button button-dark" onClick={() => setDialog('create')}>＋ &nbsp;Create a trip</button>
            <button className="button button-light" onClick={() => setDialog('join')}>Join with a code <span>↗</span></button>
          </div>
          {notice && <p className="form-error" role="alert">{notice}</p>}
          <div className="welcome-doodle">✳</div>
        </section>
      )}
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
    </main>
  )
}
