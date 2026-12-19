import { INFO_PAGES, SUPPORT_EMAIL } from '../pages'

export const metadata = { title: 'Help and Legal · Vinyl Cabinet' }

export default function Legal() {
  return (
    <>
      <h1>Help and Legal</h1>
      <p>Everything we publish about how Vinyl Cabinet works, what it does with your data and the rules for using it.</p>

      <ul className="toc">
        {INFO_PAGES.map(p => (
          <li key={p.href}>
            <a href={p.href}>{p.title}</a>
            <span> {p.blurb}</span>
          </li>
        ))}
      </ul>

      <h2>Who runs Vinyl Cabinet</h2>
      <p>Vinyl Cabinet is made by Tonso Productions. It’s free, it has no ads and it doesn’t track you.</p>
      {/* TODO(owner): add a registered business name and address if you have one. */}

      <h2>Contact</h2>
      <p>{SUPPORT_EMAIL ? <>Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.</> : <>See the <a href="/support/">Support</a> page.</>}</p>
    </>
  )
}
