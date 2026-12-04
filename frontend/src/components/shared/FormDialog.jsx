export default function FormDialog({
  title,
  children,
  close,
  onSubmit,
  busy,
  submitLabel = 'Continue',
  submitDisabled = false,
}) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close()
      }}
    >
      <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <button className="modal-close" onClick={close} aria-label="Close">×</button>
        <span className="eyebrow">A LITTLE ADMIN, THEN BACK TO THE GOOD STUFF</span>
        <h2 id="modal-title">{title}</h2>
        <form className="stack-form" onSubmit={onSubmit}>
          {children}
          <button className="button button-dark full-button" disabled={busy || submitDisabled}>
            {busy ? 'Saving…' : submitLabel} <span>↗</span>
          </button>
        </form>
      </section>
    </div>
  )
}
