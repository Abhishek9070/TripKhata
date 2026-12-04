import { useState } from 'react'

export default function AuthPage({ busy, notice, onSubmit, onClearNotice }) {
  const [mode, setMode] = useState('register')

  function changeMode() {
    setMode((current) => current === 'register' ? 'login' : 'register')
    onClearNotice()
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="brand-lockup"><span className="brand-mark">tk</span><span>tripkhata</span></div>
        <div className="auth-intro">
          <span className="eyebrow">GOOD TIMES, CLEAR TABS</span>
          <h1>Make memories.<br /><span>Not mental math.</span></h1>
          <p>Keep every bite, bill and shared expense in one happy place.</p>
        </div>
        <form className="stack-form" onSubmit={(event) => onSubmit(event, mode)}>
          <h2>{mode === 'register' ? 'Create your account' : 'Welcome back'}</h2>
          {mode === 'register' && <label>Your name<input name="name" placeholder="e.g. Aanya Sharma" required minLength="2" maxLength="60" /></label>}
          <label>Email address<input name="email" type="email" placeholder="you@example.com" autoComplete="email" required /></label>
          <label>Password<input name="password" type="password" placeholder="At least 8 characters" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} minLength="8" required /></label>
          <p className="auth-location-note">After you sign in, your browser will ask once for location permission. Geo-tags are optional.</p>
          {notice && <p className="form-error" role="alert">{notice}</p>}
          <button className="button button-dark full-button" disabled={busy}>
            {busy ? 'One moment…' : mode === 'register' ? 'Get started' : 'Sign in'} <span>↗</span>
          </button>
          <p className="switch-auth">
            {mode === 'register' ? 'Already have an account?' : 'New to TripKhata?'}
            {' '}<button type="button" onClick={changeMode}>{mode === 'register' ? 'Sign in' : 'Create account'}</button>
          </p>
        </form>
        <div className="auth-foot"><span>✳ Built for the “one more kachori” moments</span><span>Private to your crew</span></div>
      </section>
      <aside className="auth-art">
        <div className="art-top"><span>YOUR TRIP, IN GOOD COMPANY</span><span>01 — 04</span></div>
        <div className="food-photo art-photo">
          <div className="photo-caption"><span>✳ &nbsp;THE STREET FOOD TRAIL</span><strong>Good food.<br />Better company.</strong></div>
        </div>
        <div className="art-note"><span className="note-icon">↗</span><p>One shared tab.<br /><strong>Zero awkward maths.</strong></p><span className="note-dots">● ● ●</span></div>
        <div className="art-bottom"><span>SNACKS SHARED. MEMORIES KEPT.</span><span>✳ &nbsp;✳ &nbsp;✳</span></div>
      </aside>
    </main>
  )
}
