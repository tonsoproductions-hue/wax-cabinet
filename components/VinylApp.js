'use client'
import { useState, useEffect, useEffectEvent, useCallback, useMemo, useRef, useSyncExternalStore } from 'react'
import { supabase, ownCoverPath, uploadCover } from '@/lib/supabase'
import { rotateImage } from '@/lib/images'
import { sortAlbums, loadCollection, pickRandom, savedCrate, saveCrate, forgetCrate } from '@/lib/albums'
import demoAlbums from '@/lib/demo-albums.json'
import { NavBar, TabBar, AlertView, ShuffleIcon, GearIcon } from '@/components/ui'
import ImportScreen from '@/components/ImportScreen'
import AlbumList from '@/components/AlbumList'
import AlbumDetail from '@/components/AlbumDetail'
import Nano, { NANO_COLORS } from '@/components/Nano'
import Gallery from '@/components/Gallery'
import Jukebox from '@/components/Jukebox'
import Deck from '@/components/Deck'
import SettingsScreen from '@/components/SettingsScreen'
import { Welcome, FirstRecord, LoadFailed, LoadingCrate, CrateBanner } from '@/components/Onboarding'
import { initNative } from '@/lib/native'
import { useTheme } from '@/lib/use-theme'

// The third tab ('coverflow') is the theme's browse screen: its label, icon
// and component come from the active theme (lib/themes.js).
const BROWSERS = { nano: Nano, deck: Deck, gallery: Gallery, jukebox: Jukebox }

const NO_RECORDS = []

const noSubscribe = () => () => {}

// The website shows this collection to signed-out visitors. Leave it unset in
// the iOS build so the app opens on its welcome screen instead.
const FEATURED_OWNER = process.env.NEXT_PUBLIC_FEATURED_OWNER || null

function savedNanoColor() {
  try {
    const c = localStorage.getItem('wax-nano-color')
    if (c in NANO_COLORS) return c
  } catch {
    // Storage can be unavailable (private mode); fall back to silver.
  }
  return 'silver'
}

// iOS only delivers motion events after the page asks from a tap.
function requestMotionAccess() {
  const DM = window.DeviceMotionEvent
  if (typeof DM?.requestPermission === 'function') DM.requestPermission().catch(() => {})
}

// The app itself, in its device frame: /app on the website (app/app/page.js),
// and the whole of the iOS build (app/page.js).
export default function VinylApp() {
  // URL options: ?c=<owner id> opens a shared collection, &g=<genre> pre-filters it,
  // ?demo shows the sample crate, ?signin opens Sign In (the home page's buttons). Read after hydration (server snapshot is empty).
  const search = useSyncExternalStore(noSubscribe, () => window.location.search, () => '')
  const params = useMemo(() => new URLSearchParams(search), [search])
  const sharedOwner = params.get('c')
  const sharedGenre = params.get('g')
  const demo = params.has('demo')

  const [user, setUser] = useState(null)
  const [authReady, setAuthReady] = useState(false)
  // Opening or leaving the demo overrides ?demo in the address.
  const [demoChoice, setDemoChoice] = useState(null)
  // Whose records `collection` holds, so one crate never shows under another's name.
  const [loadedCrate, setLoadedCrate] = useState(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  // Counts changes to records, so a load that started before one isn't used.
  const edits = useRef(0)
  const [justAdded, setJustAdded] = useState(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settingsView, setSettingsView] = useState('main')
  // Sign In opened from outside Settings: Back returns there, not to Settings.
  const [signInOnly, setSignInOnly] = useState(false)
  const [collection, setCollection] = useState([])
  const [tab, setTab] = useState('albums')
  const [detail, setDetail] = useState(null)
  const [editing, setEditing] = useState(false)
  // Your Wish List opens from a row on the Add tab, like an iPod menu.
  const [wishOpen, setWishOpen] = useState(false)
  const [flowIndex, setFlowIndex] = useState(0)
  const [nanoColor, setNanoColor] = useState(() => typeof window === 'undefined' ? 'silver' : savedNanoColor())
  const [alert, setAlert] = useState(null)
  const theme = useTheme()
  const Browser = BROWSERS[theme.browse.screen]
  const browseTab = { id: 'coverflow', label: theme.browse.label, icon: theme.browse.icon }
  // Share links can't add records, so their Wish List takes Add's place.
  const tabs = [
    sharedOwner && sharedOwner !== user?.id ? { id: 'wishlist', label: 'Wish List' } : { id: 'import', label: 'Add' },
    { id: 'albums', label: 'Albums' },
    browseTab,
  ]
  const [shufflePool, setShufflePool] = useState(null)
  const recentPicks = useRef([])

  const viewingShared = !!sharedOwner && sharedOwner !== user?.id
  const inDemo = demoChoice ?? demo
  const canEdit = !!user && !inDemo && !viewingShared
  // Demo records live only in this browser, so they can be removed without signing in.
  const canManage = canEdit || inDemo
  // Whose records are on screen: a shared link's owner, you, or the website's featured crate.
  const viewedOwner = sharedOwner ?? user?.id ?? FEATURED_OWNER
  const crateId = inDemo ? 'demo' : viewedOwner ?? 'none'
  const loaded = loadedCrate === crateId
  const records = loaded ? collection : NO_RECORDS
  // Wish-list records share the table with owned ones (wanted = true).
  const albums = useMemo(() => sortAlbums(records.filter(r => !r.wanted)), [records])
  const wishList = useMemo(() => sortAlbums(records.filter(r => r.wanted)), [records])
  const showWelcome = loaded && !viewedOwner && !inDemo
  const flowAt = Math.min(flowIndex, Math.max(0, albums.length - 1))

  const ask = useCallback((title, message, buttons = ['OK']) =>
    new Promise(resolve => setAlert({ title, message, buttons, resolve })), [])

  function choose(label) {
    alert.resolve(label)
    setAlert(null)
  }

  const showDemo = () => { setDemoChoice(true); setSettingsOpen(false); setTab('albums') }

  // Set by a fresh sign-in, so an empty crate opens on the Add tab.
  const justSignedIn = useRef(false)
  const onSignedIn = useEffectEvent(() => {
    justSignedIn.current = true
    setDemoChoice(false)
    setSettingsOpen(false)
  })

  useEffect(() => {
    // Supabase repeats SIGNED_IN on page load and when the tab regains focus;
    // only the change from signed out to signed in is a new sign-in.
    let known = false
    let signedIn = false
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (known && session && !signedIn) onSignedIn()
      if (event === 'INITIAL_SESSION') known = true
      if (event === 'SIGNED_OUT') forgetCrate()
      signedIn = !!session
      setUser(u => (u?.id === session?.user?.id ? u : session?.user ?? null))
      // The home page's Sign In buttons link here with ?signin.
      if (event === 'INITIAL_SESSION' && !session && new URLSearchParams(window.location.search).has('signin')) {
        setSettingsView('signin')
        setSignInOnly(true)
        setSettingsOpen(true)
      }
      setAuthReady(true)
    })
    const stopNative = initNative(supabase)
    return () => {
      data.subscription.unsubscribe()
      stopNative.then(stop => stop())
    }
  }, [])

  // Reload whenever whose collection we're showing changes (sign in, sign out, shared link).
  const isOwn = !inDemo && !!user && viewedOwner === user.id
  useEffect(() => {
    if (!authReady && !inDemo) return
    let cancelled = false
    async function load() {
      const show = rows => {
        setCollection(rows)
        setLoadedCrate(crateId)
      }
      if (inDemo) return show(demoAlbums)
      if (!viewedOwner) return show([])
      const saved = isOwn && savedCrate(viewedOwner)
      if (saved) show(saved)
      setLoadFailed(false)
      try {
        let rows, before
        do {
          before = edits.current
          rows = await loadCollection(supabase, viewedOwner)
          if (cancelled) return
        } while (edits.current !== before) // changed something meanwhile: these rows are out of date
        show(rows)
        if (justSignedIn.current) {
          justSignedIn.current = false
          if (isOwn && !rows.length) setTab('import')
        }
      } catch (err) {
        console.error('Loading collection failed:', err)
        // With a saved copy on screen, leave it there.
        if (!cancelled && !saved) setLoadFailed(true)
      }
    }
    load()
    return () => { cancelled = true }
  }, [inDemo, authReady, viewedOwner, isOwn, crateId, attempt])

  useEffect(() => {
    if (isOwn && loadedCrate === user.id) saveCrate(user.id, collection)
  }, [isOwn, loadedCrate, user, collection])

  function switchTab(id) {
    setTab(id)
    setSettingsOpen(false)
    setDetail(null)
    setShufflePool(null)
    setEditing(false)
    setWishOpen(false)
  }

  function openSettings(view = 'main') {
    setSettingsView(view)
    setSignInOnly(view === 'signin')
    setSettingsOpen(true)
    setEditing(false)
  }

  function openAlbum(album) {
    setJustAdded(null)
    setShufflePool(null)
    setDetail(album)
  }

  function nextPick(pool) {
    const pick = pickRandom(pool, recentPicks.current)
    if (pick) recentPicks.current = [pick.id, ...recentPicks.current].slice(0, 50)
    return pick
  }

  function shuffle(pool) {
    const pick = nextPick(pool)
    if (!pick) return
    setShufflePool(pool)
    setDetail(pick)
  }

  // Shake to shuffle, like the 4th-generation iPod nano.
  const onShake = useEffectEvent(() => {
    if ((tab === 'albums' || tab === 'coverflow') && !settingsOpen && !alert && albums.length > 1) shuffle(albums)
  })
  useEffect(() => {
    // A shake is a sharp change (> 15 m/s²) on at least two axes between
    // readings 100ms apart; one-axis bumps like setting the phone down don't count.
    let prev = null
    let lastShake = 0
    function onMotion(e) {
      const a = e.accelerationIncludingGravity
      const now = Date.now()
      if (!a || a.x == null || (prev && now - prev.t < 100)) return
      if (prev) {
        const jolted = [a.x - prev.x, a.y - prev.y, a.z - prev.z].filter(d => Math.abs(d) > 15).length
        if (jolted >= 2 && now - lastShake > 1500) {
          lastShake = now
          onShake()
        }
      }
      prev = { x: a.x, y: a.y, z: a.z, t: now }
    }
    window.addEventListener('devicemotion', onMotion)
    return () => window.removeEventListener('devicemotion', onMotion)
  }, [])

  function chooseNanoColor(c) {
    setNanoColor(c)
    try { localStorage.setItem('wax-nano-color', c) } catch { /* not persisted */ }
  }

  async function deleteRecord(album, { confirm = true } = {}) {
    if (confirm) {
      const choice = album.wanted
        ? await ask('Remove from Wish List?', `“${album.title}” will be removed from your wish list.`, ['Cancel', 'Remove'])
        : await ask('Remove Album?', `“${album.title}” will be removed from your collection.`, ['Cancel', 'Remove'])
      if (choice !== 'Remove') return
    }
    if (!album.demo) {
      const { error } = await supabase.from('vinyl_records').delete().eq('id', album.id)
      if (error) {
        ask('Couldn’t Remove Album', error.message)
        return
      }
      // Tidy up the cover photo too; older covers outside the user's folder stay put.
      const coverPath = ownCoverPath(album.image_url, user?.id)
      if (coverPath) supabase.storage.from('album-art').remove([coverPath])
    }
    edits.current++
    setCollection(c => c.filter(r => r.id !== album.id))
    setShufflePool(p => p?.filter(r => r.id !== album.id) ?? null)
    setDetail(d => (d?.id === album.id ? null : d))
  }

  // Saves a change to one record (demo records only change on screen).
  async function updateRecord(album, changes) {
    if (!album.demo) {
      const { error } = await supabase.from('vinyl_records').update(changes).eq('id', album.id)
      if (error) {
        ask('Couldn’t Save Change', error.message)
        return false
      }
    }
    const apply = r => (r?.id === album.id ? { ...r, ...changes } : r)
    edits.current++
    setCollection(c => c.map(apply))
    setShufflePool(p => p?.map(apply) ?? null)
    setDetail(apply)
    return true
  }

  const toggleFavorite = album => updateRecord(album, { favorite: !album.favorite })

  // Turns your own cover photo 90° clockwise, uploads it and tidies away the old one.
  // Covers saved before photos were resized come back at 800px too.
  async function rotateCover(album) {
    try {
      const oldPath = ownCoverPath(album.image_url, user?.id)
      const image_url = await uploadCover(await rotateImage(album.image_url), user.id)
      if (await updateRecord(album, { image_url }) && oldPath) {
        supabase.storage.from('album-art').remove([oldPath])
      }
    } catch (err) {
      console.error('rotateCover failed:', err)
      ask('Couldn’t Rotate Cover', err.message)
    }
  }

  // A wish-list record you've bought moves into the collection.
  async function gotIt(album) {
    if (await updateRecord(album, { wanted: false })) {
      setTab('albums')
      setWishOpen(false)
    }
  }

  function handleAdded(record) {
    edits.current++
    setCollection(c => [record, ...c])
    setJustAdded(record.id)
    setTab(record.wanted ? 'import' : 'albums')
    setWishOpen(!!record.wanted)
    setDetail(record)
  }

  // Your wish list inside Import, or the Wish List tab on a share link.
  const showWish = (tab === 'import' && wishOpen && canEdit) || tab === 'wishlist'

  // Records that aren't yours: say so, and offer your own crate.
  const banner = loaded && !viewingShared && !detail && !settingsOpen && tab !== 'import' && albums.length > 0 && (inDemo || !user) && (
    <CrateBanner
      text={inDemo ? 'You’re browsing a demo crate.' : 'You’re browsing a featured crate.'}
      action={user ? 'My Crate' : 'Start Yours'}
      onAction={() => (user ? setDemoChoice(false) : openSettings('signin'))}
    />
  )

  let nav = null
  if (detail) {
    nav = (
      <NavBar
        variant="black"
        title={detail.wanted ? 'Wished For' : 'Now Playing'}
        left={<button className="bar-btn back" onClick={() => { setDetail(null); setShufflePool(null) }}>{tab === 'coverflow' ? theme.browse.label : showWish ? 'Wish List' : 'Albums'}</button>}
        right={shufflePool?.length > 1 && (
          <button className="bar-btn" onClick={() => shuffle(shufflePool)}><ShuffleIcon color="#fff" size={16} />Again</button>
        )}
      />
    )
  } else if (!settingsOpen) {
    // Settings gear top-left (Back on your Wish List), Edit top-right. Shared links get neither.
    const gear = showWish && !viewingShared ? (
      <button className="bar-btn back" onClick={() => { setWishOpen(false); setEditing(false) }}>Add Record</button>
    ) : !viewingShared && (
      <button className="bar-btn icon" aria-label="Settings" onClick={() => openSettings()}><GearIcon /></button>
    )
    // Edit is always offered on your own Albums and Wish List; signed out, it leads to Sign In.
    const listed = showWish ? wishList : albums
    const edit = (tab === 'albums' || showWish) && !viewingShared && listed.length > 0 && (
      <button
        className={`bar-btn${editing ? ' done' : ''}`}
        onClick={() => (canManage ? setEditing(e => !e) : openSettings('signin'))}
      >
        {editing ? 'Done' : 'Edit'}
      </button>
    )
    // Share links: Sign In when signed out, then a way back to your own crate.
    const account = viewingShared && (user
      ? <button className="bar-btn" onClick={() => { window.location.href = window.location.pathname }}>My Crate</button>
      : <button className="bar-btn" onClick={() => openSettings('signin')}>Sign In</button>)
    nav = (
      <NavBar
        title={showWish ? 'Wish List' : { import: 'Add Record', coverflow: theme.browse.label }[tab] ?? (viewingShared ? 'Shared Albums' : 'Albums')}
        left={gear}
        right={edit || account}
      />
    )
  }

  return (
    <div className="device">
      <div className="screen">
        {nav}
        {banner}
        {settingsOpen ? (
          <SettingsScreen
            user={user}
            view={settingsView}
            setView={setSettingsView}
            onClose={() => setSettingsOpen(false)}
            albums={albums}
            shareOwnerId={viewedOwner}
            ask={ask}
            signInOnly={viewingShared || signInOnly}
          />
        ) : detail ? (
          <AlbumDetail
            key={detail.id}
            album={detail}
            onDelete={canManage ? a => deleteRecord(a) : null}
            onFavorite={canManage ? toggleFavorite : null}
            onGotIt={canManage ? gotIt : null}
            // Only photos you uploaded; Discogs covers are already upright.
            onAddAnother={canEdit && detail.id === justAdded && !detail.wanted ? () => switchTab('import') : null}
            onRotate={canEdit && ownCoverPath(detail.image_url, user?.id) ? rotateCover : null}
          />
        ) : loadFailed && !loaded ? (
          <LoadFailed onRetry={() => { setLoadFailed(false); setAttempt(n => n + 1) }} onDemo={showDemo} />
        ) : !loaded ? (
          <LoadingCrate />
        ) : showWish ? (
          <AlbumList
            kind="wishlist"
            albums={wishList}
            readOnly={viewingShared}
            editing={editing && canManage}
            onOpen={openAlbum}
            onDelete={a => deleteRecord(a, { confirm: false })}
          />
        ) : tab === 'import' ? (
          canEdit
            ? <ImportScreen user={user} onAdded={handleAdded} ask={ask} firstTime={albums.length === 0} wishCount={wishList.length} onOpenWishList={() => setWishOpen(true)} />
            : <Welcome onSignIn={() => openSettings('signin')} onDemo={albums.length ? null : showDemo} />
        ) : showWelcome ? (
          <Welcome onSignIn={() => openSettings('signin')} onDemo={showDemo} />
        ) : canEdit && albums.length === 0 ? (
          <FirstRecord onAdd={() => switchTab('import')} />
        ) : tab === 'albums' || (viewingShared && tab !== 'coverflow') ? (
          <AlbumList
            // Remount once the URL is read so a shared link's genre takes effect.
            key={sharedGenre ?? 'all'}
            albums={albums}
            initialGenre={sharedGenre}
            editing={editing && canManage}
            onOpen={openAlbum}
            onDelete={a => deleteRecord(a, { confirm: false })}
            onShuffle={pool => { requestMotionAccess(); shuffle(pool) }}
          />
        ) : (
          <Browser
            albums={albums}
            index={flowAt}
            setIndex={setFlowIndex}
            color={nanoColor}
            setColor={chooseNanoColor}
            onSelect={openAlbum}
            onMenu={() => switchTab('albums')}
            onShuffle={() => nextPick(albums)}
          />
        )}
        {/* Shared links are browse-only: Wish List, Albums and the browse tab. */}
        <TabBar tabs={tabs} active={tab} onChange={switchTab} />
        <AlertView alert={alert} onChoose={choose} />
      </div>
    </div>
  )
}
