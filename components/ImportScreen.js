'use client'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { supabase, authHeaders, apiUrl, uploadCover, ownCoverPath } from '@/lib/supabase'
import { GENRES, CONDITIONS } from '@/lib/genres'
import { Chevron, Spinner } from '@/components/ui'
import { prepareCover, rotateImage, toBase64 } from '@/lib/images'
import { getScanMode } from '@/lib/models'

const EMPTY_FORM = {
  artist: '', title: '', year: '', genre: 'Jazz',
  label: '', condition: 'Near Mint (NM)', discogs_id: '', market_value: ''
}

const TEXT_FIELDS = [
  ['Artist', 'artist', 'text'],
  ['Title', 'title', 'text'],
  ['Year', 'year', 'numeric'],
  ['Label', 'label', 'text'],
  ['Value ($)', 'market_value', 'decimal'],
  ['Discogs ID', 'discogs_id', 'numeric'],
]

// The server gives up on Claude within ~35s and on Discogs within 10s; these
// are the app's own backstops.
const PHOTO_TIMEOUT_MS = 20_000
const CLAUDE_TIMEOUT_MS = 45_000
const DISCOGS_TIMEOUT_MS = 15_000

// Discogs serves a blank spacer.gif for releases without artwork.
const realCover = url => (url && !url.endsWith('.gif') ? url : null)

const LOADING_RELEASE = 'Loading release details…'

function PhotoInput({ onFile, ...props }) {
  return <input type="file" accept="image/*" className="photo-input" onChange={e => { onFile(e.target.files[0]); e.target.value = '' }} {...props} />
}

function PhotoCell({ className, title, text, onFile, ...props }) {
  const [dragging, setDragging] = useState(false)
  return (
    <label
      className={`cell tappable photo-cell ${className}${dragging ? ' dragging' : ''}`}
      onDragOver={e => { e.preventDefault(); setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={e => { e.preventDefault(); setDragging(false); onFile(e.dataTransfer.files[0]) }}
    >
      <PhotoInput onFile={onFile} {...props} />
      <span className="photo-icon">
        <svg viewBox="0 0 30 30" fill="#4a4a4a" aria-hidden="true">
          <path fillRule="evenodd" d="M5 9h3.2l2-3h7.6l2 3H23a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 23 23H5a1.5 1.5 0 0 1-1.5-1.5v-11A1.5 1.5 0 0 1 5 9zm9 2.5a5 5 0 1 0 0 10a5 5 0 1 0 0-10z" />
        </svg>
      </span>
      <span className="grow">{title}<small>{text}</small></span>
    </label>
  )
}

// Releases already looked up, so going back to a pressing is instant.
const releases = new Map()

// firstTime: the crate is empty, so say how to get a good photo.
export default function ImportScreen({ user, onAdded, ask, firstTime, wishCount = 0, onOpenWishList }) {
  const [photo, setPhoto] = useState(null) // { blob, url } once resized
  const [processing, setProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [procStatus, setProcStatus] = useState('')
  const [discogsResults, setDiscogsResults] = useState([])
  const [selectedDiscogs, setSelectedDiscogs] = useState(null)
  const [tracklist, setTracklist] = useState([])
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [identifiedBy, setIdentifiedBy] = useState(null)
  const [identified, setIdentified] = useState(false)
  // Fixing a wrong match: answers the owner rejected, their hint for Claude,
  // and a free-text Discogs search.
  const [rejected, setRejected] = useState([])
  const [hint, setHint] = useState('')
  const [discogsQuery, setDiscogsQuery] = useState('')
  // Text search instead of a photo: what's typed in the box, the search
  // being identified, and the cover of the chosen pressing (used as the
  // record's artwork when there's no photo).
  const [searchText, setSearchText] = useState('')
  const [textQuery, setTextQuery] = useState('')
  const [discogsCover, setDiscogsCover] = useState(null)
  // With both a photo and a chosen pressing, the Discogs cover is saved
  // unless the owner picks their own photo.
  const [usePhoto, setUsePhoto] = useState(false)
  const started = !!(photo || textQuery || processing)

  // Shows a photo by its blob, releasing the one before it.
  const photoUrl = useRef(null)
  function showPhoto(blob) {
    if (photoUrl.current) URL.revokeObjectURL(photoUrl.current)
    photoUrl.current = blob ? URL.createObjectURL(blob) : null
    setPhoto(blob ? { blob, url: photoUrl.current } : null)
  }

  // Once it's clear the owner's own photo will be the cover, it uploads while
  // they check the details, so saving doesn't wait for it. If they change
  // their mind, the upload is deleted.
  const early = useRef(null) // { blob, url: promise }
  function uploadEarly(blob) {
    if (!blob || early.current?.blob === blob) return
    discardUpload()
    const url = uploadCover(blob, user.id)
    url.catch(() => {}) // saving tries again and reports it
    early.current = { blob, url }
  }
  function discardUpload() {
    early.current?.url
      .then(url => supabase.storage.from('album-art').remove([ownCoverPath(url, user.id)]))
      .catch(() => {})
    early.current = null
  }
  const uploadedCover = blob => (early.current?.blob === blob
    ? early.current.url.catch(() => uploadCover(blob, user.id))
    : uploadCover(blob, user.id))

  // Everything known about the last record, cleared before starting another.
  function clearRecord() {
    discardUpload()
    showPhoto(null)
    setTextQuery('')
    setDiscogsResults([])
    setSelectedDiscogs(null)
    setDiscogsCover(null)
    setUsePhoto(false)
    setTracklist([])
    setRejected([])
    setHint('')
    setDiscogsQuery('')
    setIdentifiedBy(null)
    setIdentified(false)
    setForm(EMPTY_FORM)
  }

  async function handleFile(file) {
    if (!file) return
    clearRecord()
    const req = startRequest(PHOTO_TIMEOUT_MS)
    setProcessing(true)
    setProgress(10)
    setProcStatus('Preparing your photo…')
    let blob
    try {
      // Claude reads the resize and storage keeps it; the original stays on the device.
      blob = await prepareCover(file)
      endRequest(req)
      if (isStale(req)) return
    } catch (err) {
      endRequest(req)
      if (isStale(req)) return
      console.error('prepareCover failed:', err)
      resetImport()
      ask('Couldn’t Open That Photo', 'Try a JPEG or PNG, or take a new photo.')
      return
    }
    showPhoto(blob)
    identify({ photo: blob })
  }

  // One request at a time: a new scan or search, or Start Over, cancels the
  // previous one, and late answers from a cancelled request are ignored. Each
  // request also gives up after a time limit so the screen can never hang.
  const active = useRef(null)

  function startRequest(ms) {
    active.current?.controller.abort()
    const req = { controller: new AbortController(), timedOut: false }
    req.timer = setTimeout(() => { req.timedOut = true; req.controller.abort() }, ms)
    active.current = req
    return req
  }
  const endRequest = req => clearTimeout(req.timer)
  const isStale = req => active.current !== req
  function cancelRequest() {
    if (!active.current) return
    endRequest(active.current)
    active.current.controller.abort()
    active.current = null
  }

  const discardOnLeave = useEffectEvent(discardUpload)
  // Leaving the screen stops whatever it was waiting for.
  useEffect(() => () => {
    if (photoUrl.current) URL.revokeObjectURL(photoUrl.current)
    active.current?.controller.abort()
    active.current = null
    discardOnLeave()
  }, [])

  function finishProcessing(status) {
    setProcessing(false)
    setProgress(100)
    setProcStatus(status)
  }

  // What Claude identifies from: the photo, or the words typed in the search box.
  const currentSource = () => (photo ? { photo: photo.blob } : { text: textQuery })

  // source: { photo } (a JPEG blob) or { text } for a typed search.
  // retry: the owner says the last answer was wrong (or added a hint), so the
  // server skips to a stronger model and avoids the rejected answers.
  async function identify(source, { retry = false, hint: withHint, rejected: skip } = {}) {
    const isText = !!source.text
    const req = startRequest(CLAUDE_TIMEOUT_MS)
    setProcessing(true)
    setProcStatus(isText
      ? (retry ? 'Claude is thinking of another match…' : 'Claude is working out which record that is…')
      : (retry ? 'Claude is taking a closer look…' : 'Claude is reading the cover…'))
    setProgress(25)
    try {
      const [base64, auth] = await Promise.all([isText ? null : toBase64(source.photo), authHeaders()])
      const content = isText ? { text: source.text } : { base64, mediaType: 'image/jpeg' }
      const resp = await fetch(apiUrl('/api/claude'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...auth },
        body: JSON.stringify({ ...content, scanMode: getScanMode(), retry, hint: withHint || undefined, rejected: skip?.length ? skip : undefined }),
        signal: req.controller.signal,
      })
      const { error, album, identifiedBy: model, repeated } = await resp.json()
      endRequest(req)
      if (isStale(req)) return
      if (error) {
        // Server messages (daily limit, photo too large) are written for people.
        finishProcessing(resp.status === 429 || resp.status === 413 ? error : 'Couldn’t identify it. Fill in the details below.')
        return
      }
      setIdentifiedBy(model ?? null)
      if (!album) {
        finishProcessing(isText
          ? 'Couldn’t work out that record. Try other words or search Discogs below.'
          : retry ? 'Still couldn’t read it. Try a hint or search Discogs below.' : 'Couldn’t read the cover. Fill in the details below.')
        return
      }
      if (repeated) {
        finishProcessing(`Claude still thinks this is ${album.title}. Add a hint or search Discogs below.`)
        return
      }
      // A new answer replaces the old pick, so drop its Discogs id, price and tracks.
      setForm(f => ({ ...f, ...album, discogs_id: '', market_value: '' }))
      setIdentified(true)
      setSelectedDiscogs(null)
      setDiscogsCover(null)
      setTracklist([])
      const query = `${album.artist} ${album.title}`.trim()
      setDiscogsQuery(query)
      setProgress(55)
      await searchDiscogs(query, source.photo)
    } catch (err) {
      endRequest(req)
      if (isStale(req)) return
      console.error('identify failed:', err)
      finishProcessing(req.timedOut
        ? 'Claude took too long. Try again or search Discogs below.'
        : 'Couldn’t identify it. Fill in the details below.')
    }
  }

  function askAgain() {
    const guess = [form.artist, form.title].filter(Boolean).join(' — ')
    const next = guess && !rejected.includes(guess) ? [...rejected, guess] : rejected
    setRejected(next)
    identify(currentSource(), { retry: true, hint: hint.trim(), rejected: next })
  }

  function askWithHint(e) {
    e.preventDefault()
    if (!hint.trim()) return
    identify(currentSource(), { retry: true, hint: hint.trim(), rejected })
  }

  // Look a record up by name or description instead of a photo.
  function searchByText(e) {
    e.preventDefault()
    const q = searchText.trim()
    if (!q) return
    clearRecord()
    setTextQuery(q)
    setProgress(10)
    identify({ text: q })
  }

  function searchDiscogsYourself(e) {
    e.preventDefault()
    if (!discogsQuery.trim()) return
    setSelectedDiscogs(null)
    searchDiscogs(discogsQuery.trim())
  }

  // photo: becomes the cover if Discogs has nothing.
  async function searchDiscogs(q, photo) {
    const req = startRequest(DISCOGS_TIMEOUT_MS)
    setProcessing(true)
    setProcStatus('Searching Discogs…')
    try {
      const resp = await fetch(apiUrl(`/api/discogs?q=${encodeURIComponent(q)}`), { signal: req.controller.signal })
      const data = await resp.json()
      endRequest(req)
      if (isStale(req)) return
      if (data.error) throw new Error(data.error)
      const results = data.results?.slice(0, 4) || []
      setDiscogsResults(results)
      if (!results.length) uploadEarly(photo)
      finishProcessing(results.length > 0 ? 'Choose your pressing below.' : 'No Discogs matches. Fill in the details below.')
    } catch (err) {
      endRequest(req)
      if (isStale(req)) return
      console.error('searchDiscogs failed:', err)
      setDiscogsResults([])
      finishProcessing(req.timedOut
        ? 'Discogs took too long. Try the search again or fill in the details below.'
        : 'Discogs search failed. Fill in the details below.')
    }
  }

  async function pickDiscogs(result) {
    setSelectedDiscogs(result.id)
    setDiscogsCover(realCover(result.cover_image) || realCover(result.thumb))
    setForm(f => ({ ...f, discogs_id: String(result.id) }))
    setProcStatus(LOADING_RELEASE)
    const req = startRequest(DISCOGS_TIMEOUT_MS)
    let d
    try {
      d = releases.get(result.id)
      if (!d) {
        const resp = await fetch(apiUrl(`/api/discogs?id=${result.id}`), { signal: req.controller.signal })
        d = await resp.json()
      }
      endRequest(req)
      if (!d.error) releases.set(result.id, d)
      if (isStale(req)) return
      if (d.error) throw new Error(d.error)
    } catch (err) {
      endRequest(req)
      if (isStale(req)) return
      console.error('pickDiscogs failed:', err)
      setProcStatus(req.timedOut ? 'Discogs took too long. Tap the pressing to try again.' : 'Couldn’t load release details.')
      return
    }
    setForm(f => ({
      ...f,
      artist: d.artists?.[0]?.name?.replace(/\s*\(\d+\)$/, '') || f.artist || '',
      title: d.title || f.title || '',
      year: String(d.year || f.year || ''),
      label: d.labels?.[0]?.name || f.label || '',
      market_value: d.lowest_price != null ? d.lowest_price.toFixed(2) : f.market_value || '',
      discogs_id: String(result.id)
    }))
    // The release's primary image is its front cover; fall back to the search result's.
    const primary = realCover(d.images?.find(i => i.type === 'primary')?.uri)
    if (primary) setDiscogsCover(primary)
    setTracklist(d.tracklist?.slice(0, 12) || [])
    setProcStatus('Release loaded.')
  }

  // Turns the photo that will be saved; Claude has already read it either way.
  async function rotatePhoto() {
    try {
      const turned = await rotateImage(photo.blob)
      showPhoto(turned)
      if (early.current) uploadEarly(turned)
    } catch (err) {
      ask('Couldn’t Rotate Photo', err.message)
    }
  }

  function resetImport() {
    cancelRequest()
    clearRecord()
    setProcessing(false)
    setProgress(0)
    setProcStatus('')
    setSearchText('')
  }

  // wanted: save to the wish list instead of the collection.
  async function addRecord({ wanted = false } = {}) {
    setSaving(wanted ? 'wishlist' : 'collection')
    try {
      // The chosen pressing's Discogs cover is used when there is one (no upload);
      // otherwise, or if the owner chose their own photo, the photo is uploaded.
      const uploadPhoto = photo && (usePhoto || !discogsCover)
      const image_url = uploadPhoto ? await uploadedCover(photo.blob) : discogsCover

      const { data, error } = await supabase.from('vinyl_records').insert([{
        ...form,
        year: form.year ? parseInt(form.year) : null,
        market_value: form.market_value ? parseFloat(form.market_value) : null,
        discogs_id: form.discogs_id ? parseInt(form.discogs_id) : null,
        image_url,
        tracklist,
        // Only sent when true, so adding to the collection still works before migration 004.
        ...(wanted ? { wanted: true } : {}),
        owner_id: user.id
      }]).select()
      if (error) throw new Error(error.message)

      if (uploadPhoto) early.current = null // it belongs to the record now
      resetImport()
      onAdded(data[0])
    } catch (err) {
      console.error('addRecord failed:', err)
      ask('Couldn’t Save Record', err.message)
    } finally {
      setSaving(false)
    }
  }

  const loadingRelease = !!selectedDiscogs && procStatus === LOADING_RELEASE
  const canSave = !saving && !loadingRelease && !!(form.artist.trim() || form.title.trim())

  const set = key => e => setForm(f => ({ ...f, [key]: e.target.value }))

  return (
    <div className="scroll pinstripes">
      {/* Hidden mid-scan so nothing sits above the results. */}
      {!started && (
        <>
          {firstTime && (
            <div className="first-tip">
              <strong>Add your first record</strong>
              <span>Lay it flat in even light and fill the frame with the cover.</span>
            </div>
          )}
          <div className="group">
            {/* Phones open the camera in one tap, with the library a row below.
                Computers get one target that also takes a dropped file. */}
            <PhotoCell className="on-touch" capture="environment" onFile={handleFile} title="Take a Photo" text="Point your camera at the cover" />
            <PhotoCell className="on-mouse" onFile={handleFile} title="Choose Album Photo" text="Or drop a cover photo here" />
            <label className="cell tappable on-touch library-cell">
              <PhotoInput onFile={handleFile} />
              <span className="grow">Choose from Library</span>
              <Chevron />
            </label>
            <form className="cell field compose" onSubmit={searchByText}>
              <span className="field-label">No photo?</span>
              <input aria-label="Artist, album or a description" type="search" value={searchText} onChange={e => setSearchText(e.target.value)} maxLength={300} enterKeyHint="search" placeholder="Artist, album or a description" />
              <button className="cell-btn" type="submit" disabled={!searchText.trim()}>Find</button>
            </form>
          </div>
          <div className="group-footer">Claude reads the cover or what you type, then Discogs finds the pressing.</div>

          <div className="group">
            <button className="cell" onClick={onOpenWishList}>
              <span className="grow">Wish List</span>
              <span className="wish-count">{wishCount > 0 && wishCount}</span>
              <Chevron />
            </button>
          </div>
          <div className="group-footer">Records you’re hunting for. Add one with Add to Wish List after a scan or search.</div>
        </>
      )}

      {started && (
        <>
          <div className="group">
            <div className="cell proc-cell">
              {photo
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={photo.url} className="thumb" alt="" />
                : <span className="thumb search-thumb" aria-hidden="true">
                    <svg viewBox="0 0 14 14"><circle cx="5.5" cy="5.5" r="4.2" fill="none" stroke="#7f7f7f" strokeWidth="1.6" /><path d="M8.6 8.6L13 13" stroke="#7f7f7f" strokeWidth="1.8" strokeLinecap="round" /></svg>
                  </span>}
              <div className="grow">
                {identified || selectedDiscogs ? [form.title, form.artist].filter(Boolean).join(' by ') : processing ? 'Identifying…' : 'Not identified'}
                {textQuery && <small className="ellipsis">“{textQuery}”</small>}
                <small>{procStatus}</small>
                {identifiedBy && !processing && <small>Read by {identifiedBy}</small>}
                <div className="progress"><i style={{ width: progress + '%' }} /></div>
              </div>
              {processing && <Spinner />}
            </div>
          </div>
          <div className="button-row">
            {photo && <button className="gloss-btn" onClick={rotatePhoto}>↻ Rotate Photo</button>}
            <button className="gloss-btn" onClick={resetImport}>Start Over</button>
          </div>
        </>
      )}

      {discogsResults.length > 0 && (
        <>
          <div className="group-label">Discogs Pressings</div>
          <div className="group">
            {discogsResults.map(r => (
              <button key={r.id} aria-pressed={selectedDiscogs === r.id} className="cell pressing" onClick={() => pickDiscogs(r)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {r.thumb ? <img src={r.thumb} className="thumb" alt="" /> : <span className="thumb art-ph" />}
                <span className="grow">
                  <span>{r.title}</span>
                  <small>{[r.country, r.year, r.label?.[0], `#${r.id}`].filter(Boolean).join(' · ')}</small>
                </span>
                {selectedDiscogs === r.id && <span className="check">✓</span>}
              </button>
            ))}
          </div>
        </>
      )}

      {started && !processing && (
        <>
          <div className="group-label">Not Right?</div>
          <div className="group">
            <button className="cell" onClick={askAgain}>
              <span className="grow">
                Wrong Album — Ask Again
                <small>
                  {rejected.length
                    ? `A stronger model looks again, skipping ${rejected.length} wrong ${rejected.length === 1 ? 'answer' : 'answers'}`
                    : 'A stronger model takes another look'}
                </small>
              </span>
              <Chevron />
            </button>
            {photo && (
              // A typed search is already the hint, so this is only for photos.
              <form className="cell field compose" onSubmit={askWithHint}>
                <span className="field-label">Hint</span>
                <input aria-label="Hint" value={hint} onChange={e => setHint(e.target.value)} maxLength={300} enterKeyHint="send" placeholder="e.g. Blue Note, 1965" />
                <button className="cell-btn" type="submit" disabled={!hint.trim()}>Ask</button>
              </form>
            )}
            <form className="cell field compose" onSubmit={searchDiscogsYourself}>
              <span className="field-label">Discogs</span>
              <input aria-label="Search Discogs" type="search" value={discogsQuery} onChange={e => setDiscogsQuery(e.target.value)} enterKeyHint="search" placeholder="Artist, title or catalogue no." />
              <button className="cell-btn" type="submit" disabled={!discogsQuery.trim()}>Search</button>
            </form>
          </div>
          <div className="group-footer">{photo ? 'Ask Again and Hint use' : 'Ask Again uses'} a stronger model. Picking a Discogs pressing above fills in its details.</div>
        </>
      )}

      {started && !processing && (
        <>
          {photo && discogsCover && (
            <>
              <div className="group-label">Cover Art</div>
              <div className="group">
                <button className="cell" aria-pressed={!usePhoto} onClick={() => setUsePhoto(false)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={discogsCover} className="thumb" alt="" />
                  <span className="grow">
                    Discogs Cover
                    <small>A clean scan of this pressing</small>
                  </span>
                  {!usePhoto && <span className="check">✓</span>}
                </button>
                <button className="cell" aria-pressed={usePhoto} onClick={() => { setUsePhoto(true); uploadEarly(photo.blob) }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo.url} className="thumb" alt="" />
                  <span className="grow">
                    Use My Photo
                    <small>Show your own copy</small>
                  </span>
                  {usePhoto && <span className="check">✓</span>}
                </button>
              </div>
            </>
          )}

          <div className="group-label">Details</div>
          <div className="group">
            {TEXT_FIELDS.map(([label, key, inputMode]) => (
              <label key={key} className="cell field">
                <span className="field-label">{label}</span>
                <input value={form[key]} inputMode={inputMode} onChange={set(key)} placeholder="—" />
              </label>
            ))}
            <label className="cell field">
              <span className="field-label">Genre</span>
              <select value={form.genre} onChange={set('genre')}>
                {GENRES.map(g => <option key={g}>{g}</option>)}
              </select>
              <Chevron />
            </label>
            <label className="cell field">
              <span className="field-label">Condition</span>
              <select value={form.condition} onChange={set('condition')}>
                {CONDITIONS.map(c => <option key={c}>{c}</option>)}
              </select>
              <Chevron />
            </label>
          </div>

          {tracklist.length > 0 && (
            <>
              <div className="group-label">Tracklist</div>
              <div className="group">
                {tracklist.map((t, i) => (
                  <div key={i} className="cell track-cell">
                    <span className="pos">{t.position}</span>
                    <span className="grow ellipsis">{t.title}</span>
                    <span className="dur">{t.duration}</span>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Stays in view, so a good match can be saved without scrolling past the details. */}
          <div className="save-bar">
            <button className="gloss-btn" onClick={() => addRecord({ wanted: true })} disabled={!canSave}>
              {saving === 'wishlist' ? 'Saving…' : 'Add to Wish List'}
            </button>
            <button className="big-btn" onClick={() => addRecord()} disabled={!canSave}>
              {saving === 'collection' ? 'Saving…' : 'Add to Collection'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
