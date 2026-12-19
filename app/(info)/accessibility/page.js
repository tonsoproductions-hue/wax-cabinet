import { SUPPORT_EMAIL, UPDATED } from '../pages'

export const metadata = { title: 'Accessibility · Vinyl Cabinet' }

export default function Accessibility() {
  return (
    <>
      <h1>Accessibility</h1>
      <p className="updated">Last updated {UPDATED}</p>

      <p>We want everyone who loves records to be able to use Vinyl Cabinet. We aim to meet the Web Content Accessibility Guidelines (WCAG) 2.2 at level AA in the default look, and we treat accessibility problems as bugs.</p>

      <h2>How it’s built</h2>
      <ul>
        <li>The default look is built for good colour contrast, visible keyboard focus and tap targets at least 44 points across.</li>
        <li>Screens are built to work with VoiceOver on iPhone and with a keyboard on the web, and buttons and controls have text labels.</li>
        <li>Text follows your device’s text size where the layout allows.</li>
        <li>Animations are kept short, and the app respects your device’s Reduce Motion setting where it can.</li>
        <li>Everything you can do with a photo you can also do by typing: search by name or description instead of scanning a cover.</li>
      </ul>

      <h2>Known limits</h2>
      <ul>
        <li><strong>Retro looks.</strong> Classic iPod, Wood Hi-Fi, Silver Receiver and Diner Jukebox recreate old hardware. Small labels and reflections on the controls can be harder to read. If they’re hard to read, switch to the default look in Settings → Appearance.</li>
        <li><strong>Cover Flow and the turntable.</strong> These browse screens are mostly visual. The Albums list shows the same records in an accessible list.</li>
        <li><strong>Shake to shuffle.</strong> It needs motion. The Shuffle button does the same thing.</li>
        <li><strong>Cover art.</strong> Covers are described by artist and title, not by what’s in the artwork.</li>
      </ul>

      <h2>Tell us what’s not working</h2>
      <p>If something gets in your way, {SUPPORT_EMAIL ? <>email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a></> : <>contact us through the <a href="/support/">Support</a> page</>}. Tell us the screen, what you were trying to do, and the device and assistive technology you use. We aim to reply within five working days.</p>
    </>
  )
}
