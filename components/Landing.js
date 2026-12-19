import Link from 'next/link'
import { THEMES } from '@/lib/themes'
import { INFO_PAGES } from '@/app/(info)/pages'

const STEPS = [
  ['Snap a cover', 'Take a photo or type what you remember about the record. Even a worn sleeve can be enough.'],
  ['Match the pressing', 'Compare releases from Discogs by year, country and label to find the copy in your hands.'],
  ['Build your crate', 'Save the tracklist and price with the record. Filter by genre, shuffle your picks or share your shelf.'],
]

const FAQ = [
  ['Is it free?', 'Yes. Each account gets 40 lookups a day. You can try the demo without signing in.'],
  ['How does it recognize a record?', 'Claude reads the cover photo or your description. Discogs supplies the pressings, tracklists and prices. You choose the release that matches your copy.'],
  ['What if my record has no barcode?', 'The app reads the artwork itself. You can also type the name or a description, or search Discogs directly.'],
  ['Do I need to install anything?', 'Vinyl Cabinet runs in your browser on phones and computers. Add it to your phone’s home screen for a full-screen view.'],
  ['Who can see my collection?', 'Anyone with your share link can browse while Public Collection is on. Turn it off in Settings to keep your collection private. You can also export a spreadsheet of your records.'],
]

function Arrow() {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7" /></svg>
}

function Brand() {
  return <span className="vs-brand">Vinyl Cabinet</span>
}

function Sleeve() {
  return (
    <div className="lp-sleeve" aria-hidden="true">
      <div className="lp-record"><i>A</i></div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/after-hours.webp" alt="" width="1254" height="1254" fetchPriority="high" />
      <div className="lp-match">
        <svg width="28" height="28" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 11V6a3 3 0 0 1 3-3h5m10 0h5a3 3 0 0 1 3 3v5m0 10v5a3 3 0 0 1-3 3h-5m-10 0H6a3 3 0 0 1-3-3v-5" />
          <path d="m10 16 4 4 8-9" />
        </svg>
        <span><strong>After Hours</strong>Leon Ellis · 1962</span>
      </div>
    </div>
  )
}

function StepIcon({ index }) {
  return (
    <svg className="lp-step-icon" width="60" height="60" viewBox="0 0 60 60" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      {[
        <g key="camera"><path d="M5 21q0-4 4-4h10l4-7h14l4 7h10q4 0 4 4v25q0 4-4 4H9q-4 0-4-4Z" /><circle cx="30" cy="33" r="11" fill="var(--vs-accent)" /><path d="M45 24h3" /></g>,
        <g key="match"><circle cx="25" cy="25" r="20" /><circle cx="25" cy="25" r="12" fill="var(--vs-accent)" /><circle cx="25" cy="25" r="2" /><path d="m40 40 14 14" strokeWidth="5" /></g>,
        <g key="crate"><path d="M10 26V8h40v18M15 26V14h30v12M20 26v-6h20v6" /><path d="M5 26h50l-4 26H9Z" fill="var(--vs-accent)" /><path d="M23 34h14" /></g>,
      ][index]}
    </svg>
  )
}

export default function Landing() {
  return (
    <div className="lp-root">
      <header className="lp-top">
        <Brand />
        <nav aria-label="On this page">
          <a href="#how">How it works</a>
          <a href="#themes">Themes</a>
          <a href="#faq">FAQ</a>
        </nav>
        <Link className="lp-btn" href="/app">Open app <Arrow /></Link>
      </header>
      <main>
        <section className="lp-hero">
          <div>
            <p className="lp-eyebrow">
              <svg width="37" height="20" viewBox="0 0 37 20" stroke="var(--vs-accent)" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
                <path d="M2 9v2m5-5v8m5-12v16m5-13v10m5-7v4m5-9v14m5-10v6" />
              </svg>
              For record collectors
            </p>
            <h1>Your vinyl,<br />cataloged<span>.</span></h1>
            <p className="lp-intro">Snap a photo of a record cover, match the pressing on Discogs, and build a collection you can browse anywhere.</p>
            <div className="lp-actions">
              <Link className="lp-btn primary" href="/app?signin">Start for free <Arrow /></Link>
              <Link className="lp-btn secondary" href="/app?demo">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 2q0-2 2-1l9 6q1 1 0 2l-9 6q-2 1-2-1Z" /></svg>
                Try the demo
              </Link>
            </div>
          </div>
          <Sleeve />
        </section>
        <section id="how" className="lp-section">
          <h2>How it works</h2>
          <ol className="lp-grid">
            {STEPS.map(([title, text], i) => (
              <li key={title}>
                <StepIcon index={i} />
                <h3><span>0{i + 1}</span>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </section>
        <section id="themes" className="lp-section">
          <h2>Choose your look</h2>
          <p>Switch themes in Settings. Your records stay right where you left them.</p>
          <ul className="lp-grid">
            {Object.values(THEMES).map(t => (
              <li key={t.id}>
                <div className={'lp-preview ' + t.id} aria-hidden="true">
                  <div><i /><i /><i /></div>
                </div>
                <h3>{t.name}</h3>
                <p>{t.blurb}</p>
              </li>
            ))}
          </ul>
        </section>
        <section id="faq" className="lp-section">
          <div><h2>FAQ</h2><a href="/faq/">More questions <Arrow /></a></div>
          <div>
            {FAQ.map(([q, a]) => (
              <details key={q} name="lp-faq"><summary>{q}</summary><p>{a}</p></details>
            ))}
          </div>
        </section>
      </main>
      <footer className="lp-section lp-foot">
        <div><Brand /><Link className="lp-btn" href="/app?signin">Sign in <Arrow /></Link></div>
        <nav aria-label="Help and legal">
          {INFO_PAGES.map(p => <a href={p.href} key={p.href}>{p.title}</a>)}
          <a href="/legal/">All pages</a>
        </nav>
        <p>Vinyl Cabinet by Tonso Productions. Covers read by Claude. Pressings from Discogs. Vinyl Cabinet is independent of Discogs, Anthropic and Apple.</p>
      </footer>
    </div>
  )
}
