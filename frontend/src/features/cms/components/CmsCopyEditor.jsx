'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import CmsShell from './CmsShell'
import CmsPendingAuth from './CmsPendingAuth'
import { fetchCurrentAdmin, fetchSiteCopy, saveSiteCopy, uploadCopyImage } from '../services/cmsApi'
import { shrinkImage } from '../services/shrinkImage'
import { FOCUS_OPTIONS, editableFields, focusOf, withFocus } from '@/features/copy/copyFields'
import { EDIT_MESSAGE } from '@/features/copy/useSiteCopy'
import { SHOW_MENU_IN_CMS, contactCopyPage, copyPageTrail, copyPageTree, homeCopyPage, landingCopyPages, menuCopyPage } from '@/features/landing/pageConfigs'

// Only the pages in the CMS menu (the website's menu) can be edited.
const menuIds = new Set()
const collectIds = (items) => items.forEach((item) => (item.copyId ? menuIds.add(item.copyId) : collectIds(item.children || [])))
collectIds(copyPageTree())
// Desktop preview is rendered at a real desktop width and scaled to fit, so it
// shows the desktop layout (e.g. the full navbar) even in a narrower panel.
const DESKTOP_WIDTH = 1280
const PHONE_WIDTH = 390

const pages = [homeCopyPage, ...(SHOW_MENU_IN_CMS ? [menuCopyPage] : []), ...landingCopyPages().filter((page) => menuIds.has(page.id)), contactCopyPage]
// Open on the first page of the menu (Solutions Overview) when none is chosen.
// Open on the first page in the menu (Home) when none is chosen.
const firstPage = pages[0]?.id

function formatDate(value) {
  if (!value) return ''
  const date = new Date(value.replace(' ', 'T'))
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

// Describes a width:height shape in words, e.g. "landscape, about 3:2".
const COMMON_RATIOS = [
  [16, 9], [3, 2], [4, 3], [5, 4], [1, 1], [4, 5], [3, 4], [2, 3], [9, 16],
]
function shapeOf(width, height) {
  const ratio = width / height
  const kind = ratio > 1.12 ? 'landscape' : ratio < 0.89 ? 'portrait' : 'square'
  const [w, h] = COMMON_RATIOS.reduce((best, pair) => (Math.abs(pair[0] / pair[1] - ratio) < Math.abs(best[0] / best[1] - ratio) ? pair : best))
  const close = Math.abs(w / h - ratio) / ratio < 0.06
  return { ratio, kind, label: close ? `${kind}, about ${w}:${h}` : `${kind}, ${ratio.toFixed(2)}:1` }
}

// A picture: how it looks in its frame on the page, replace (upload) and reset.
// `frame` is the picture's box on the page (measured in the desktop preview):
// pictures are cropped to fill it, so the frame's shape is what matters.
function ImageEditor({ field, edit, state, draft, canEdit, onChange, frame }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [size, setSize] = useState(null)
  const value = draft ?? edit?.text ?? field.text
  const changed = value !== field.text

  // Pixel size of the picture currently chosen, to warn about shape and sharpness.
  useEffect(() => {
    setSize(null)
    const probe = new Image()
    probe.onload = () => setSize({ width: probe.naturalWidth, height: probe.naturalHeight })
    probe.src = value
  }, [value])

  async function handleFile(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setBusy(true)
    setError('')
    try {
      // Large photos are made smaller first, so they fit the server's upload limit.
      const upload = await shrinkImage(file)
      if (upload.size > 5 * 1024 * 1024) {
        setError(`That picture is ${(upload.size / 1048576).toFixed(1)} MB. Use one under 5 MB (save it smaller or as JPG).`)
        return
      }
      const result = await uploadCopyImage(upload)
      onChange(field, result.url)
    } catch (err) {
      setError(err.message || 'The picture could not be uploaded.')
    } finally {
      setBusy(false)
    }
  }

  const frameShape = frame?.width && frame?.height ? shapeOf(frame.width, frame.height) : null
  const crops = frame && frame.fit !== 'contain' && frame.fit !== 'scale-down'
  // Twice the on-screen size stays sharp on high-resolution screens.
  const ideal = frameShape ? { width: Math.round(frame.width * 2), height: Math.round(frame.height * 2) } : null
  const pictureShape = size ? shapeOf(size.width, size.height) : null
  const mismatch = frameShape && pictureShape && crops && Math.abs(pictureShape.ratio - frameShape.ratio) / frameShape.ratio > 0.2
  const lost = mismatch ? (pictureShape.ratio < frameShape.ratio ? 'top and bottom' : 'left and right sides') : ''
  const tooSmall = ideal && size && size.width < ideal.width * 0.6
  const focus = focusOf(value)
  const shownPosition = FOCUS_OPTIONS.find((option) => option.value === focus)?.position || frame?.position || 'center'

  return (
    <div className={`rounded-xl p-1 ${draft !== undefined ? 'bg-amber-50/60 ring-1 ring-amber-200' : ''}`}>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="text-xs font-black uppercase tracking-wide text-slate-500">{field.label}</span>
        {draft !== undefined && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-black text-amber-800">Unsaved</span>}
        {draft === undefined && state === 'live' && (
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-black text-emerald-700">
            Replaced{edit.updatedBy ? ` by ${edit.updatedBy}` : ''}{edit.updatedAt ? `, ${formatDate(edit.updatedAt)}` : ''}
          </span>
        )}
      </div>

      {frameShape ? (
        <>
          <p className="m-0 mb-1 text-[11px] font-black uppercase tracking-wide text-slate-400">As it appears on the page</p>
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100" style={{ aspectRatio: `${frame.width} / ${frame.height}`, maxHeight: 260 }}>
            <img
              src={value}
              alt=""
              className="block h-full w-full"
              style={{ objectFit: frame.fit || 'cover', objectPosition: shownPosition }}
            />
          </div>
        </>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-[repeating-conic-gradient(#f1f5f9_0_25%,#fff_0_50%)] bg-[length:16px_16px]">
          <img src={value} alt="" className="mx-auto block max-h-56 w-auto max-w-full object-contain" />
        </div>
      )}

      {canEdit && frameShape && crops && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="text-xs font-black text-slate-600">Show:</span>
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5" role="group" aria-label="Which part of the picture to show">
            {FOCUS_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={focus === option.value}
                onClick={() => onChange(field, withFocus(value, focus === option.value ? '' : option.value))}
                className={`rounded-md px-3 py-1 text-xs font-black ${focus === option.value ? 'bg-omni-blue text-white' : 'text-slate-600 hover:bg-slate-100'}`}
              >
                {option.label}
              </button>
            ))}
          </div>
          {!focus && <span className="text-[11px] text-slate-400">(page default)</span>}
        </div>
      )}

      {mismatch && (
        <p className="m-0 mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold leading-5 text-amber-800">
          This picture is {pictureShape.kind} but the space is {frameShape.kind}, so its {lost} are cut off (as shown above). A {frameShape.kind} picture
          fits better{pictureShape.kind === 'portrait' ? ', or use Show: Top to keep faces in view' : ''}.
        </p>
      )}
      {!mismatch && tooSmall && (
        <p className="m-0 mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold leading-5 text-amber-800">
          This picture is only {size.width} px wide, so it may look blurry. Use one at least {ideal.width} px wide.
        </p>
      )}
      {error && <p className="m-0 mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">{error}</p>}

      {canEdit && (
        <div className="mt-3 flex flex-wrap gap-2">
          <label className={`cursor-pointer rounded-xl bg-omni-blue px-4 py-2 text-sm font-black text-white ${busy ? 'pointer-events-none opacity-60' : ''}`}>
            {busy ? 'Uploading…' : 'Replace picture'}
            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" onChange={handleFile} />
          </label>
          {changed && (
            <button type="button" onClick={() => onChange(field, field.text)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-black text-slate-700">
              Reset to original
            </button>
          )}
        </div>
      )}

      <p className="m-0 mt-3 text-xs leading-5 text-slate-600">
        {frameShape ? (
          <>
            <span className="font-black">Best fit:</span> a {frameShape.label} picture, at least {ideal.width} × {ideal.height} px
            {crops ? '. Pictures are cropped to fill this space.' : '.'}{' '}
          </>
        ) : null}
        JPG, PNG, WebP or GIF. Large photos are made smaller automatically.
      </p>
      {size && (
        <p className="m-0 mt-1 text-xs text-slate-500">
          This picture: {size.width} × {size.height} px ({shapeOf(size.width, size.height).kind}).
          {changed && (
            <>
              {' '}
              <a href={field.text} target="_blank" rel="noreferrer" className="text-omni-blue underline">
                View the original
              </a>
            </>
          )}
        </p>
      )}
    </div>
  )
}

// One editable field, shown in the visual editor's side panel.
function FieldEditor(props) {
  if (props.field.kind === 'image') return <ImageEditor {...props} />
  return <TextFieldEditor {...props} />
}

function TextFieldEditor({ field, edit, state, draft, canEdit, onChange, autoFocus }) {
  const value = draft ?? edit?.text ?? field.text
  const changedFromOriginal = value !== field.text
  const inputId = `copy-${field.path}`
  const InputTag = field.long || value.length > 90 ? 'textarea' : 'input'

  return (
    <div className={`rounded-xl ${draft !== undefined ? 'bg-amber-50/60 ring-1 ring-amber-200' : ''} p-1`}>
      <div className="mb-1 flex flex-wrap items-center gap-2">
        <label htmlFor={inputId} className="text-xs font-black uppercase tracking-wide text-slate-500">
          {field.label}
        </label>
        {draft !== undefined && (
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-black text-amber-800">Unsaved</span>
        )}
        {draft === undefined && state === 'live' && (
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-black text-emerald-700">
            Edited{edit.updatedBy ? ` by ${edit.updatedBy}` : ''}{edit.updatedAt ? `, ${formatDate(edit.updatedAt)}` : ''}
          </span>
        )}
        {draft === undefined && state === 'stale' && (
          <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-black text-red-700">
            Not showing: the page was updated since this edit
          </span>
        )}
      </div>
      <InputTag
        id={inputId}
        value={value}
        disabled={!canEdit}
        autoFocus={autoFocus}
        rows={InputTag === 'textarea' ? Math.min(10, Math.max(3, Math.ceil(value.length / 70))) : undefined}
        onChange={(event) => onChange(field, event.target.value)}
        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50 disabled:text-slate-600"
      />
      {changedFromOriginal && (
        <div className="mt-1 flex flex-wrap items-start justify-between gap-2 text-xs text-slate-500">
          <p className="m-0 min-w-0 flex-1">
            <span className="font-black">Original:</span> {field.text}
          </p>
          {canEdit && (
            <button
              type="button"
              onClick={() => onChange(field, field.text)}
              className="shrink-0 rounded-lg border border-slate-200 bg-white px-2 py-1 font-black text-slate-700 hover:bg-slate-50"
            >
              Reset to original
            </button>
          )}
        </div>
      )}
      {state === 'stale' && draft === undefined && (
        <p className="m-0 mt-1 text-xs text-red-700">
          <span className="font-black">Current text on the site:</span> {field.text}
        </p>
      )}
    </div>
  )
}

export default function CmsCopyEditor() {
  const router = useRouter()
  const frameRef = useRef(null)
  const frameBoxRef = useRef(null)
  const [frameBox, setFrameBox] = useState({ width: 0, height: 0 })
  const [admin, setAdmin] = useState(null)
  const [saved, setSaved] = useState({})
  const [canEdit, setCanEdit] = useState(false)
  const [pageId, setPageId] = useState(firstPage)
  const [drafts, setDrafts] = useState({})
  const [mode, setMode] = useState('edit')
  const [device, setDevice] = useState('desktop')
  const [selected, setSelected] = useState(null)
  // A picture's box on the page (size, crop), sent by the preview when clicked.
  const [selectedFrame, setSelectedFrame] = useState(null)
  const [frameReady, setFrameReady] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let mounted = true

    async function load() {
      try {
        const me = await fetchCurrentAdmin()
        const data = await fetchSiteCopy()
        if (!mounted) return
        setAdmin(me)
        setSaved(data.pages || {})
        setCanEdit(Boolean(data.canEdit))
        const params = new URLSearchParams(window.location.search)
        const requested = params.get('page')
        if (requested && pages.some((page) => page.id === requested)) setPageId(requested)
      } catch (err) {
        if (err.status === 401) {
          router.push('/admin/login')
          return
        }
        if (mounted) setError(err.message || 'Unable to load the website copy.')
      } finally {
        if (mounted) setLoading(false)
      }
    }

    load()
    return () => {
      mounted = false
    }
  }, [router])

  const page = pages.find((item) => item.id === pageId)
  const fields = useMemo(() => (page ? editableFields(page.build()) : []), [page])
  const pageEdits = useMemo(() => saved[pageId] || {}, [pageId, saved])
  const dirtyCount = Object.keys(drafts).length
  const selectedField = fields.find((field) => field.path === selected)

  // Size of the preview area, to scale the desktop preview into it.
  useEffect(() => {
    const box = frameBoxRef.current
    if (!box) return undefined
    const observer = new ResizeObserver(([entry]) => {
      setFrameBox({ width: entry.contentRect.width, height: entry.contentRect.height })
    })
    observer.observe(box)
    return () => observer.disconnect()
  }, [loading])

  // Pick up what other people save: every 30 s, when this tab is focused again
  // and when switching pages, but never while there are unsaved edits here.
  const draftsRef = useRef(drafts)
  draftsRef.current = drafts
  const refreshSaved = useCallback(() => {
    if (Object.keys(draftsRef.current).length) return
    fetchSiteCopy()
      .then((data) => {
        if (!Object.keys(draftsRef.current).length) setSaved(data.pages || {})
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (loading) return undefined
    const onVisible = () => {
      if (!document.hidden) refreshSaved()
    }
    const timer = setInterval(refreshSaved, 30000)
    window.addEventListener('focus', refreshSaved)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', refreshSaved)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [loading, refreshSaved])

  // Leaving the page with unsaved changes asks first.
  useEffect(() => {
    if (!dirtyCount) return undefined
    const warn = (event) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirtyCount])

  // The site only uses a saved edit while the page still has the text it replaced.
  const editState = useCallback(
    (field) => {
      const edit = pageEdits[field.path]
      if (!edit) return null
      if (edit.original && edit.original !== field.text && edit.text !== field.text) return 'stale'
      return 'live'
    },
    [pageEdits],
  )

  // Every saved and unsaved edit, as the preview should show them.
  const previewEdits = useMemo(() => {
    const edits = {}
    for (const field of fields) {
      const value = drafts[field.path] ?? (editState(field) === 'live' ? pageEdits[field.path].text : undefined)
      if (value !== undefined && value !== field.text && value.trim() !== '') {
        edits[field.path] = { text: value, original: field.text }
      }
    }
    return edits
  }, [drafts, editState, fields, pageEdits])

  // Talk to the preview frame (same site; see useSiteCopy / CopyEditOverlay).
  useEffect(() => {
    function onMessage(event) {
      if (event.origin !== window.location.origin || event.source !== frameRef.current?.contentWindow) return
      if (event.data?.type === `${EDIT_MESSAGE}:ready`) setFrameReady(true)
      if (event.data?.type === `${EDIT_MESSAGE}:select`) {
        setSelected(event.data.path)
        setSelectedFrame(event.data.frame || null)
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  useEffect(() => {
    if (!frameReady) return
    frameRef.current?.contentWindow?.postMessage(
      { type: `${EDIT_MESSAGE}:state`, page: pageId, edits: previewEdits, mode, selected },
      window.location.origin,
    )
  }, [frameReady, mode, pageId, previewEdits, selected])

  function choosePage(id) {
    if (id === pageId) return
    if (dirtyCount && !window.confirm('You have unsaved changes on this page. Discard them?')) return
    setDrafts({})
    setNotice('')
    setError('')
    setSelected(null)
    setFrameReady(false)
    setPageId(id)
    refreshSaved()
    // Keep the address in step, so a refresh or shared link opens the same page.
    const url = new URL(window.location.href)
    url.searchParams.set('page', id)
    window.history.replaceState(window.history.state, '', url)
  }

  function updateDraft(field, value) {
    const savedText = pageEdits[field.path]?.text ?? field.text
    setDrafts((current) => {
      const next = { ...current }
      if (value === savedText) delete next[field.path]
      else next[field.path] = value
      return next
    })
  }

  async function handleSave() {
    const empty = fields.find((field) => drafts[field.path] !== undefined && drafts[field.path].trim() === '')
    if (empty) {
      setError(`"${empty.section} › ${empty.label}" is empty. Type some text, or use Reset to go back to the original.`)
      return
    }

    const changes = fields
      .filter((field) => drafts[field.path] !== undefined)
      .map((field) => ({
        path: field.path,
        // Typing the original text back is the same as resetting the field.
        text: drafts[field.path] === field.text ? null : drafts[field.path],
        original: field.text,
      }))

    setSaving(true)
    setError('')
    setNotice('')
    try {
      await saveSiteCopy(pageId, changes)
      const data = await fetchSiteCopy()
      setSaved(data.pages || {})
      setDrafts({})
      setNotice(`Saved ${changes.length} change${changes.length === 1 ? '' : 's'}. They are live on the website now.`)
    } catch (err) {
      if (err.status === 401) {
        setError('Your session has expired. Copy your changes somewhere safe, then log in again.')
      } else {
        setError(err.message || 'The changes could not be saved.')
      }
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <CmsPendingAuth label="Loading website copy…" />
  }

  // The CMS breadcrumb already starts with Home, so the home page is "Home page".
  const trail = !page ? [] : page.id === '/' ? ['Home page'] : copyPageTrail(page.id)

  const headerTools = (
    <div className="ya-tools">
      <div className="ya-segment" role="group" aria-label="Click mode">
        <button type="button" aria-pressed={mode === 'edit'} onClick={() => setMode('edit')} title="Click text on the page to edit it">
          Edit text
        </button>
        <button type="button" aria-pressed={mode === 'browse'} onClick={() => setMode('browse')} title="Use the page normally, e.g. open FAQs">
          Browse page
        </button>
      </div>
      <div className="ya-segment ya-segment--device" role="group" aria-label="Preview size">
        <button type="button" aria-pressed={device === 'desktop'} onClick={() => setDevice('desktop')}>
          Desktop
        </button>
        <button type="button" aria-pressed={device === 'mobile'} onClick={() => setDevice('mobile')}>
          Phone
        </button>
      </div>
      <a href={page?.livePage || page?.id} target="_blank" rel="noreferrer" className="ya-tool-link" title="Open the live page in a new tab">
        <span className="ya-tool-link__text">Live page</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M7 17 17 7M9 7h8v8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </a>
    </div>
  )

  return (
    <CmsShell
      admin={admin}
      title={trail[0] || 'Website'}
      breadcrumbs={trail.slice(1)}
      headerTools={headerTools}
      copyPage={pageId}
      onCopyPageSelect={choosePage}
    >
      {!canEdit && (
        <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-bold text-amber-800">
          You can view the website copy. Only managers and super admins can change it.
        </p>
      )}
      {error && (
        <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700" role="status">
          {notice}
        </p>
      )}

      <div className={`grid gap-4 ${selectedField ? 'lg:grid-cols-[minmax(0,1fr)_340px]' : ''}`}>
        <div
          ref={frameBoxRef}
          className="relative h-[calc(100vh-150px)] min-h-[520px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm"
        >
          {(() => {
            const scale = device === 'desktop' && frameBox.width && frameBox.width < DESKTOP_WIDTH ? frameBox.width / DESKTOP_WIDTH : 1
            const width = device === 'mobile' ? PHONE_WIDTH : scale < 1 ? DESKTOP_WIDTH : frameBox.width || '100%'
            return (
              <iframe
                key={pageId}
                ref={frameRef}
                title={`Preview of ${page?.label}`}
                src={`${page?.preview || pageId}?cms-edit=1`}
                className="absolute top-0 block border-0 bg-white"
                style={{
                  width,
                  height: frameBox.height ? frameBox.height / scale : '100%',
                  left: device === 'mobile' ? `calc(50% - ${PHONE_WIDTH / 2}px)` : 0,
                  transform: scale < 1 ? `scale(${scale})` : undefined,
                  transformOrigin: 'top left',
                }}
              />
            )
          })()}
        </div>

        {selectedField && (
          <aside className="fixed inset-x-3 bottom-3 z-30 max-h-[55vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-lg lg:sticky lg:inset-auto lg:top-24 lg:z-auto lg:h-fit lg:max-h-none lg:shadow-sm">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <p className="m-0 text-[11px] font-black uppercase tracking-wide text-slate-400">{selectedField.section}</p>
                <h2 className="m-0 text-base font-black text-omni-ink">{selectedField.kind === 'image' ? 'Change picture' : 'Edit text'}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-black text-slate-600 hover:bg-slate-50"
              >
                Done
              </button>
            </div>
            <FieldEditor
              key={selectedField.path}
              field={selectedField}
              edit={pageEdits[selectedField.path]}
              state={editState(selectedField)}
              draft={drafts[selectedField.path]}
              canEdit={canEdit}
              onChange={updateDraft}
              frame={selectedField.kind === 'image' ? selectedFrame : null}
              autoFocus
            />
          </aside>
        )}
      </div>

      {canEdit && dirtyCount > 0 && (
        <div className="sticky bottom-4 z-20 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-lg">
          <p className="m-0 text-sm font-black text-omni-ink">
            {dirtyCount} unsaved change{dirtyCount === 1 ? '' : 's'}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setDrafts({})}
              disabled={saving}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-black text-slate-700"
            >
              Discard
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="rounded-xl bg-omni-blue px-5 py-2 text-sm font-black text-white disabled:opacity-60"
            >
              {saving ? 'Saving…' : 'Save and publish'}
            </button>
          </div>
        </div>
      )}
    </CmsShell>
  )
}
