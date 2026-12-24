'use client'
// What people see before they have records on screen: the welcome, the way
// into an account, the loading placeholder and the first-record prompt.

const STEPS = [
  ['Snap the cover', 'Or type what you remember about it.'],
  ['Pick your pressing', 'Discogs fills in the label, year and tracks.'],
  ['Browse your crate', 'Shuffle it, flip through it or share it.'],
]

function Screen({ title, text, children }) {
  return (
    <div className="scroll pinstripes">
      <div className="empty start">
        <span className="studio-emblem" aria-hidden="true" />
        <strong>{title}</strong>
        {text && <small>{text}</small>}
      </div>
      {children}
    </div>
  )
}

function Steps() {
  return (
    <ol className="group start-steps">
      {STEPS.map(([title, text]) => <li key={title} className="cell"><span>{title}<small>{text}</small></span></li>)}
    </ol>
  )
}

// Signed out with nothing to show, or on the Add tab.
export function Welcome({ onSignIn, onDemo }) {
  return (
    <Screen title="Start Your Crate" text="Catalog your vinyl with a photo of each cover.">
      <Steps />
      <button className="big-btn" onClick={onSignIn}>Continue with Email</button>
      {onDemo && (
        <div className="button-row start-more">
          <button className="gloss-btn" onClick={onDemo}>Look Around First</button>
        </div>
      )}
      <div className="group-footer start-note">Free, with no password to remember.</div>
    </Screen>
  )
}

// Signed in, with an empty crate.
export function FirstRecord({ onAdd }) {
  return (
    <Screen title="Add Your First Record" text="Grab any record nearby. It takes one photo.">
      <Steps />
      <button className="big-btn" onClick={onAdd}>Add a Record</button>
    </Screen>
  )
}

export function LoadFailed({ onRetry, onDemo }) {
  return (
    <Screen title="Couldn’t Load Records" text="Check your connection and try again. Your records are safe.">
      <button className="big-btn" onClick={onRetry}>Try Again</button>
      <div className="button-row start-more">
        <button className="gloss-btn" onClick={onDemo}>Browse a Demo Crate</button>
      </div>
    </Screen>
  )
}

// Album rows in outline while the crate loads.
export function LoadingCrate() {
  return (
    <div className="scroll albums loading-crate" role="status" aria-label="Loading records">
      {Array.from({ length: 8 }, (_, i) => <div key={i} className="album-row"><i /><span><i /><i /></span></div>)}
    </div>
  )
}

// Sits above someone else's records to say whose they are and how to start.
export function CrateBanner({ text, action, onAction }) {
  return (
    <div className="crate-banner">
      <span>{text}</span>
      <button className="cell-btn" onClick={onAction}>{action}</button>
    </div>
  )
}
