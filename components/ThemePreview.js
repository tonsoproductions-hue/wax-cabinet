// A miniature of each browser, shared by Appearance and the public home page.
export default function ThemePreview({ theme }) {
  const [bar, page, accent] = theme.swatch
  return (
    <span className={`theme-preview ${theme.id}`} aria-hidden="true"
      style={{ '--bar': bar, '--page': page, '--accent': accent }}>
      <span><i /><i /><i /></span>
    </span>
  )
}
