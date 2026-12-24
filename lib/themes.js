// Swappable looks for the whole app. A theme is three things:
//
//   1. an entry here: its name, the words it uses, and which browse screen
//      its third tab shows;
//   2. a stylesheet in app/themes/<id>.css whose rules all start with
//      [data-theme="<id>"] (shared layouts in app/themes/shared.css);
//   3. optionally its own browse component, registered in BROWSERS in
//      components/VinylApp.js (the iPod's click-wheel nano, the wood theme's turntable).
//
// To add a theme: add an entry, add the stylesheet and import it in
// app/layout.tsx, then list it in THEME_GROUPS. Everything else (Settings → Appearance, saving the choice,
// applying it before first paint) follows from this list. The hook that reads
// and changes the active theme is in lib/use-theme.js.
export const THEMES = {
  studio: {
    id: 'studio',
    name: 'Studio',
    blurb: 'Warm paper, bold type and a gallery of sleeves',
    browse: { label: 'Gallery', icon: 'coverflow', screen: 'gallery' },
    themeColor: '#f8f7f2',
    swatch: ['var(--vs-black)', 'var(--vs-white)', '#ff602e'],
  },
  ipod: {
    id: 'ipod',
    name: 'Classic iPod',
    blurb: 'Pinstripes, glossy bars and a click wheel',
    // The third tab: what it's called, its icon (components/ui.js) and screen.
    browse: { label: 'Cover Flow', icon: 'coverflow', screen: 'nano' },
    // Browser chrome / home-screen status bar colour.
    themeColor: '#000000',
    // Three colours for the picker in Settings: bar, page, accent.
    swatch: ['#6d84a2', '#c5ccd4', '#2361de'],
  },
  wood: {
    id: 'wood',
    name: 'Wood Hi-Fi',
    blurb: 'Walnut, brass and a turntable',
    browse: { label: 'Turntable', icon: 'turntable', screen: 'deck' },
    themeColor: '#1e120a',
    swatch: ['#6b4223', '#efe4cf', '#c9973f'],
  },
  // Silver Receiver and Liner Notes reuse the turntable (components/Deck.js)
  // and re-skin it in their own stylesheets.
  silver: {
    id: 'silver',
    name: 'Silver Receiver',
    blurb: 'Aluminium, black glass and amber',
    browse: { label: 'Turntable', icon: 'turntable', screen: 'deck' },
    themeColor: '#0b0c0d',
    swatch: ['#c3c7cb', '#17191b', '#ffb224'],
  },
  diner: {
    id: 'diner',
    name: 'Diner Jukebox',
    blurb: 'Cherry red, chrome and checkerboard',
    browse: { label: 'Jukebox', icon: 'jukebox', screen: 'jukebox' },
    themeColor: '#8f1220',
    swatch: ['#c8202f', '#fdf3dd', '#1fa5a0'],
  },
  press: {
    id: 'press',
    name: 'Liner Notes',
    blurb: 'Flat paper, black ink and one blue',
    browse: { label: 'Turntable', icon: 'turntable', screen: 'deck' },
    themeColor: '#16181b',
    swatch: ['#16181b', '#f2ede2', '#2346c9'],
  },
  // Two journal looks. Scrapbook re-dresses the Gallery as polaroids; Petal
  // Diary re-dresses the turntable as a pink suitcase record player.
  scrapbook: {
    id: 'scrapbook',
    name: 'Scrapbook',
    blurb: 'Sunny graph paper, washi tape, stickers and polaroids',
    browse: { label: 'Polaroids', icon: 'coverflow', screen: 'gallery' },
    themeColor: '#f7d469',
    swatch: ['#f7d469', '#fcf7eb', '#f7a28c'],
  },
  diary: {
    id: 'diary',
    name: 'Petal Diary',
    blurb: 'Ruled blush pages, a sage ribbon and a pink record player',
    browse: { label: 'Record Player', icon: 'turntable', screen: 'deck' },
    themeColor: '#f3b0c0',
    swatch: ['#f3b0c0', '#fff6f6', '#a9cfae'],
  },
}

// How Settings → Appearance arranges them.
export const THEME_GROUPS = [
  { name: 'Clean', themes: ['studio', 'press'] },
  { name: 'Classic Gear', themes: ['ipod', 'wood', 'silver', 'diner'] },
  { name: 'Journals', themes: ['scrapbook', 'diary'] },
]

// The look a new install opens with. Change this one line to launch with a
// different default (see "Review risks" in docs/LAUNCH.md).
export const DEFAULT_THEME = 'studio'

export const THEME_STORAGE_KEY = 'vinyl-crate-theme'

// Runs in <head> before the page paints, so the saved look never flashes in
// late. Kept tiny and dependency-free; see app/layout.tsx.
export const THEME_BOOT_SCRIPT = `try{var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});document.documentElement.dataset.theme=${JSON.stringify(Object.keys(THEMES))}.indexOf(t)<0?${JSON.stringify(DEFAULT_THEME)}:t}catch(e){document.documentElement.dataset.theme=${JSON.stringify(DEFAULT_THEME)}}`
