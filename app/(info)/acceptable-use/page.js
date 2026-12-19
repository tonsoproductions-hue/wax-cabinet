import { SUPPORT_EMAIL, UPDATED } from '../pages'

export const metadata = { title: 'Acceptable Use · Vinyl Cabinet' }

export default function AcceptableUse() {
  return (
    <>
      <h1>Acceptable Use Policy</h1>
      <p className="updated">Last updated {UPDATED}</p>

      <p>Vinyl Cabinet is for cataloguing records you own or want. This policy is part of our <a href="/terms/">Terms of Use</a>. It explains what isn’t allowed so the service stays fast, affordable and safe for everyone.</p>

      <h2>Please don’t</h2>
      <ul>
        <li><strong>Overload or attack the service.</strong> This includes flooding it with requests, probing for security holes or trying to reach data that isn’t yours.</li>
        <li><strong>Get around limits.</strong> Don’t make extra accounts or use scripts to get past the daily lookup limit or any other protection.</li>
        <li><strong>Scrape or bulk-copy.</strong> Don’t harvest other people’s public collections or our Discogs results in bulk.</li>
        <li><strong>Use the scanner for anything but records.</strong> Lookups are for identifying album covers. Don’t use them to run other prompts or tasks through our AI.</li>
        <li><strong>Upload what you shouldn’t.</strong> Don’t upload anything unlawful, sexually explicit, hateful or violent, anything that shows other people without their permission, or anything you don’t have the right to share.</li>
        <li><strong>Mislead people.</strong> Don’t use a public collection or share link to impersonate someone, run scams or sell counterfeit records.</li>
        <li><strong>Resell the service.</strong> Don’t sell access to Vinyl Cabinet or pass it off as your own product.</li>
      </ul>

      <h2>Public collections</h2>
      <p>If you leave <em>Public Collection</em> on, anyone with your link can see your records and cover photos. Keep what’s in them about records. Remember that cover photos can be opened by anyone with their web address, even when your collection is private, so don’t photograph anything personal.</p>

      <h2>What happens if this policy is broken</h2>
      <p>Depending on how serious it is, we may remove content, limit lookups, turn off a public collection, or suspend or delete the account. Where we can, we’ll email you first and explain why.</p>

      <h2>Reporting a problem</h2>
      <p>If you see a collection that breaks these rules, or you think your own work has been uploaded without permission, {SUPPORT_EMAIL ? <>email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a></> : <>contact us through the <a href="/support/">Support</a> page</>} with the share link and what’s wrong.</p>
    </>
  )
}
