import { SCAN_MODES } from '@/lib/models'
import { SUPPORT_EMAIL, UPDATED } from '../pages'

export const metadata = { title: 'How We Use AI · Vinyl Cabinet' }

export default function AI() {
  return (
    <>
      <h1>How We Use AI</h1>
      <p className="updated">Last updated {UPDATED}</p>

      <nav aria-label="On this page">
        <ul className="toc">
          <li><a href="#what">What the AI does</a></li>
          <li><a href="#models">Choosing a model</a></li>
          <li><a href="#data">What’s sent and what’s kept</a></li>
          <li><a href="#accuracy">Accuracy</a></li>
          <li><a href="#limits">Daily limits</a></li>
        </ul>
      </nav>

      <h2 id="what">What the AI does</h2>
      <p>When you photograph a record cover or type a name or description, Vinyl Cabinet asks Anthropic’s Claude which album it is. Claude returns the artist, title, original year, genre, label and how confident it is. We then look up that album on Discogs for pressings, tracklists and price suggestions.</p>
      <p>That’s the only thing AI does in Vinyl Cabinet. It doesn’t write reviews, recommend records, read your collection or make decisions about your account.</p>

      <h2 id="models">Choosing a model</h2>
      <p>In the app, go to Settings → <em>Scan Model</em> to choose which model reads your covers. The choice is saved on your device and applies to every scan and typed search from then on.</p>
      <table>
        <thead>
          <tr><th>Mode</th><th>Model</th><th>Best for</th></tr>
        </thead>
        <tbody>
          {Object.values(SCAN_MODES).map(m => (
            <tr key={m.id}>
              <td><strong>{m.name}</strong></td>
              <td>{m.meta}</td>
              <td>{m.blurb}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="callout"><strong>Not sure? Leave it on Auto.</strong> Auto tries the fastest model first and only steps up to a stronger one when the first isn’t confident, so most scans are quick and the hard ones still get a careful look.</p>
      <p>Whichever mode you pick, tapping <em>Wrong Album — Ask Again</em> sends the cover to a stronger model, along with any hint you add and the answers you’ve rejected.</p>

      <h2 id="data">What’s sent and what’s kept</h2>
      <ul>
        <li><strong>Sent to Anthropic:</strong> the cover photo, resized on your device to about 800 pixels wide, or the words you typed, plus any hint you added. Nothing else: not your email, not your collection.</li>
        <li><strong>Not used for training:</strong> under Anthropic’s commercial API terms, what we send isn’t used to train its models.</li>
        <li><strong>Kept by us:</strong> a log line saying which model answered, how much text it processed and what it cost, so we can enforce the daily limit. We don’t keep the scanned photo or your typed words in that log. A cover photo is only stored if you add the record to your collection.</li>
      </ul>
      <p>The <a href="/privacy/">Privacy Policy</a> has the full details.</p>

      <h2 id="accuracy">Accuracy</h2>
      <p>AI can be wrong, especially with worn sleeves, reissues that copy the original art, bootlegs and covers with no text. Always check the result before you add it. Price suggestions come from Discogs, not from the AI, and they are not appraisals.</p>

      <h2 id="limits">Daily limits</h2>
      <p>Every scan costs us money, so each account gets a limited number of lookups per day. Stronger models cost more per scan but count the same toward your limit. If you hit the limit, you can still fill in the details by hand or search Discogs directly.</p>

      <h2>Questions</h2>
      <p>{SUPPORT_EMAIL ? <>Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.</> : <>See the <a href="/support/">Support</a> page.</>}</p>
    </>
  )
}
