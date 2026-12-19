// Every document page, in the order the footer nav and /legal/ list them.
// Add a page here when you add a folder under app/(info)/.
export const INFO_PAGES = [
  { href: '/support/', title: 'Support', blurb: 'Getting started, common problems and how to reach us.' },
  { href: '/faq/', title: 'FAQ', blurb: 'Quick answers about scanning, sharing, looks and your data.' },
  { href: '/ai/', title: 'How We Use AI', blurb: 'Which Claude models read your covers, what they see and how to choose one.' },
  { href: '/privacy/', title: 'Privacy Policy', blurb: 'What we collect, why, where it’s stored and your rights.' },
  { href: '/terms/', title: 'Terms of Use', blurb: 'The agreement for using the app and website.' },
  { href: '/acceptable-use/', title: 'Acceptable Use', blurb: 'What you can and can’t do with Vinyl Cabinet.' },
  { href: '/cookies/', title: 'Cookies and Device Storage', blurb: 'What we save in your browser or on your phone, and why.' },
  { href: '/accessibility/', title: 'Accessibility', blurb: 'Our goals, what works today and known limits.' },
  { href: '/delete-account/', title: 'Delete Your Account', blurb: 'How to remove your account and everything in it.' },
]

export const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL

// The date shown on pages revised in the December 2026 update.
export const UPDATED = 'December 18, 2026'
