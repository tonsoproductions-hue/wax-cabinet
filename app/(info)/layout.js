// Plain document pages (support, FAQ, AI, privacy, terms and the rest) linked
// from Settings, the home page footer and the App Store listing. Each page
// renders its own content; this adds the way home and the row of links to the
// other pages. The list of pages is ./pages.js.
import Link from 'next/link'
import { INFO_PAGES } from './pages'

export default function InfoLayout({ children }) {
  return (
    <div className="info-page">
      <header className="info-header">
        <Link href="/" className="info-home">Vinyl Cabinet</Link>
        <Link href="/app" className="info-open">Open the App</Link>
      </header>
      <article>{children}</article>
      <footer>
        <nav className="info-nav" aria-label="Help and legal pages">
          <ul>
            {INFO_PAGES.map(p => (
              <li key={p.href}><a href={p.href}>{p.title}</a></li>
            ))}
            <li><a href="/legal/">All Pages</a></li>
          </ul>
        </nav>
      </footer>
    </div>
  )
}
