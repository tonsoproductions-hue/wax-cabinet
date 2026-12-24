import { UPDATED } from '../pages'

export const metadata = { title: 'Cookies and Device Storage · Vinyl Cabinet' }

export default function Cookies() {
  return (
    <>
      <h1>Cookies and Device Storage</h1>
      <p className="updated">Last updated {UPDATED}</p>

      <p className="callout"><strong>Short version:</strong> no advertising cookies, no analytics, no tracking. We save only what the app needs to work and to remember your choices, and it stays on your device.</p>

      <h2>What we save on your device</h2>
      <p>Vinyl Cabinet uses your browser’s local storage (or the iPhone app’s own storage) rather than tracking cookies. Here is everything it saves:</p>
      <table>
        <thead>
          <tr><th>What</th><th>Why</th><th>Sent to us?</th></tr>
        </thead>
        <tbody>
          <tr>
            <td>Sign-in session</td>
            <td>Keeps you signed in between visits</td>
            <td>Only to our own servers and our sign-in provider (Supabase), to prove requests come from you</td>
          </tr>
          <tr>
            <td>Your chosen look</td>
            <td>Opens the app in the theme you picked in Settings → Appearance</td>
            <td>No</td>
          </tr>
          <tr>
            <td>Player colour</td>
            <td>Remembers the colour you chose for the click-wheel player</td>
            <td>No</td>
          </tr>
          <tr>
            <td>Scan model</td>
            <td>Remembers the AI model you chose in Settings → Scan Model</td>
            <td>The mode’s name is sent with each scan so we know which model to use</td>
          </tr>
          <tr>
            <td>A copy of your records</td>
            <td>Opens your crate straight away while the latest version loads. Removed when you sign out</td>
            <td>No</td>
          </tr>
        </tbody>
      </table>

      <h2>Cookies from others</h2>
      <p>We don’t embed ads, social buttons or analytics, so no other company sets cookies through Vinyl Cabinet. Cover images load from Discogs and from our storage provider, and those requests may include your IP address, as any web request does.</p>

      <h2>Clearing it</h2>
      <p>Sign out in Settings to remove your session. To remove everything, clear this site’s data in your browser settings, or delete the iPhone app. Your collection is stored with your account, so it’s still there when you sign back in.</p>

      <p>See the <a href="/privacy/">Privacy Policy</a> for everything else we collect.</p>
    </>
  )
}
