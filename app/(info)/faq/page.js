import { SUPPORT_EMAIL } from '../pages'

export const metadata = { title: 'FAQ · Vinyl Cabinet' }

// Questions grouped by topic. Answers are plain JSX so they can link to the
// other document pages.
const SECTIONS = [
  {
    id: 'basics',
    title: 'The basics',
    items: [
      ['Is it free?', <>Yes. There are no ads and no in-app purchases. Each account gets 40 lookups a day, which is plenty for an afternoon of filing records.</>],
      ['Do I need an account?', <>Not to look around: the <a href="/app?demo">demo</a> and shared collections open without one. To build your own collection, sign in with your email. We send a link and a 6-digit code, so there’s no password to remember.</>],
      ['Is there an app?', <>Vinyl Cabinet runs in the browser on iPhone, Android and computers. Add it to your home screen and it opens full screen like an app. A native iPhone app is on the way.</>],
    ],
  },
  {
    id: 'scanning',
    title: 'Scanning and identifying',
    items: [
      ['How does it know which record it is?', <>Claude, an AI model made by Anthropic, reads the cover photo or your description. Discogs supplies the pressings, tracklists and prices. See <a href="/ai/">How We Use AI</a>.</>],
      ['Can I choose which AI model it uses?', <>Yes. Go to Settings → <em>Scan Model</em>. <strong>Auto</strong> (the default) starts fast and steps up only when needed. <strong>Fast</strong>, <strong>Balanced</strong> and <strong>Most Accurate</strong> always use Claude Haiku, Sonnet or Opus. The stronger models are slower, but they’re better with obscure or worn covers.</>],
      ['It got my record wrong. What now?', <>Tap <em>Wrong Album — Ask Again</em>. You can add a hint, like “the 1987 UK reissue”, and a stronger model takes a closer look. You can also type the name instead, or search Discogs directly under <em>Not Right?</em></>],
      ['What if my record has no barcode?', <>That’s what the photo is for. If the cover is worn or obscure, type the name or a description instead (“the one with the prism on the front” works).</>],
      ['Why is there a daily limit?', <>Every lookup costs us money, and the limit keeps the app free. If you hit it, you can still fill in the details by hand or search Discogs directly. The limit resets 24 hours after your earliest lookup in that window.</>],
      ['Are the prices accurate?', <>They’re Discogs suggestions based on recent sales, not appraisals. Check before you buy, sell or insure anything.</>],
    ],
  },
  {
    id: 'collection',
    title: 'Your collection',
    items: [
      ['Who can see my collection?', <>Anyone you send your link to. Turn off <em>Public Collection</em> in Settings and only you can see your records. Cover photos you upload can still be opened by anyone who has their exact web address.</>],
      ['How do I share it?', <>Settings → <em>Share Collection Link</em>. People with the link can browse and shuffle but can’t change anything.</>],
      ['Can I export my records?', <>Yes. Settings → <em>Export Spreadsheet</em> creates a CSV file for Excel, Numbers or Google Sheets.</>],
      ['How do I change how it looks?', <>Settings → <em>Appearance</em>. Pick a look and it’s saved on that device.</>],
    ],
  },
  {
    id: 'privacy',
    title: 'Privacy and your account',
    items: [
      ['Do you track me or sell my data?', <>No. No ads, no analytics and no tracking cookies, and we never sell or share your information. See the <a href="/privacy/">Privacy Policy</a> and <a href="/cookies/">Cookies and Device Storage</a>.</>],
      ['Is my cover photo used to train AI?', <>No. Under Anthropic’s commercial API terms, what we send isn’t used for training.</>],
      ['How do I delete my account?', <>Settings → <em>Delete Account</em>. It removes your account, records and cover photos for good. Full steps are on <a href="/delete-account/">Delete Your Account</a>.</>],
    ],
  },
]

export default function FAQ() {
  return (
    <>
      <h1>Frequently Asked Questions</h1>

      <nav aria-label="Topics">
        <ul className="toc">
          {SECTIONS.map(s => <li key={s.id}><a href={`#${s.id}`}>{s.title}</a></li>)}
        </ul>
      </nav>

      {SECTIONS.map(s => (
        <section key={s.id} aria-labelledby={s.id}>
          <h2 id={s.id}>{s.title}</h2>
          {s.items.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
      ))}

      <h2>Still stuck?</h2>
      <p>Try the <a href="/support/">Support</a> page{SUPPORT_EMAIL ? <>, or email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a></> : null}.</p>
    </>
  )
}
