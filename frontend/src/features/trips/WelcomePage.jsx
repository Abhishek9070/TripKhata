import FormDialog from '../../components/shared/FormDialog'
import { getInitials } from '../../lib/formatters'

export default function WelcomePage({
  user,
  notice,
  dialog,
  busy,
  onSignOut,
  onSetDialog,
  onCreateTrip,
  onJoinTrip,
}) {
  return (
    <main className="welcome-page">
      <header className="topbar">
        <div className="brand-lockup"><span className="brand-mark">tk</span><span>tripkhata</span></div>
        <button className="user-chip" onClick={onSignOut}>
          <span className="avatar">{getInitials(user?.name)}</span>{user?.name}<span className="sign-out">Sign out</span>
        </button>
      </header>
      <section className="welcome-card">
        <span className="eyebrow">LET'S GET THE CREW TOGETHER</span>
        <h1>Every great trip<br />starts <span>around a table.</span></h1>
        <p>Create a shared khata for your group, or join one with an invite code.</p>
        <div className="welcome-actions">
          <button className="button button-dark" onClick={() => onSetDialog('create')}>＋ &nbsp;Create a trip</button>
          <button className="button button-light" onClick={() => onSetDialog('join')}>Join with a code <span>↗</span></button>
        </div>
        {notice && <p className="form-error" role="alert">{notice}</p>}
        <div className="welcome-doodle">✳</div>
      </section>
      {dialog === 'create' && (
        <FormDialog title="Start a new trip" close={() => onSetDialog('')} onSubmit={onCreateTrip} busy={busy}>
          <label>Trip name<input name="name" placeholder="e.g. Jaipur food crawl" required minLength="2" maxLength="80" autoFocus /></label>
        </FormDialog>
      )}
      {dialog === 'join' && (
        <FormDialog title="Join your crew" close={() => onSetDialog('')} onSubmit={onJoinTrip} busy={busy}>
          <label>Your name in this trip<input name="name" placeholder="The name your friends know" required minLength="2" maxLength="60" /></label>
          <label>Invite code<input name="inviteCode" placeholder="e.g. KAC-HORI" required minLength="4" maxLength="16" /></label>
        </FormDialog>
      )}
    </main>
  )
}
