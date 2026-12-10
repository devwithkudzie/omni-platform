'use client'

import { useMemo, useSyncExternalStore } from 'react'
import { applyCopy, tagCopy } from './copyFields'
// Written by scripts/build-cpanel-public-html.mjs with the copy saved in the CMS
// at build time, so the static HTML (what search engines read) has the latest text.
import publishedCopy from './publishedCopy.json'

// Edits saved after the build are fetched once per visit and swapped in.
let liveCopy = null
let request = null
const liveListeners = new Set()

// The page shows once the edits are applied (see the script in app/layout.jsx,
// which starts this request early and hides the page meanwhile).
function reveal() {
  requestAnimationFrame(() => requestAnimationFrame(() => window.__copyReveal?.()))
}

function load() {
  if (request || typeof window === 'undefined') return
  const pending =
    window.__copyRequest ||
    fetch('/api/v1/public/copy', { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : null))
      .catch(() => null)
  request = pending
    .then((payload) => {
      if (payload?.data?.pages) {
        liveCopy = payload.data.pages
        liveListeners.forEach((listener) => listener())
      }
    })
    .catch(() => {})
    .finally(reveal)
}

function subscribeLive(listener) {
  liveListeners.add(listener)
  load()
  return () => liveListeners.delete(listener)
}

// ---- Visual editor (CMS) ----
// When a page is shown inside the CMS visual editor (an iframe with
// ?cms-edit=1 on the same site), the editor sends the edits to preview and the
// page tags its text so clicks can be traced to fields (CopyEditOverlay).
export const EDIT_MESSAGE = 'omni-cms-copy'
let editState = null
const editListeners = new Set()
let editListening = false

export function isEditFrame() {
  if (typeof window === 'undefined' || window.parent === window) return false
  try {
    return new URLSearchParams(window.location.search).has('cms-edit') && window.parent.location.origin === window.location.origin
  } catch {
    return false
  }
}

function subscribeEdit(listener) {
  editListeners.add(listener)
  if (!editListening && isEditFrame()) {
    editListening = true
    window.addEventListener('message', (event) => {
      if (event.origin !== window.location.origin || event.data?.type !== `${EDIT_MESSAGE}:state`) return
      editState = event.data
      editListeners.forEach((fn) => fn())
    })
    window.parent.postMessage({ type: `${EDIT_MESSAGE}:ready` }, window.location.origin)
  }
  return () => editListeners.delete(listener)
}

const getLive = () => liveCopy
const getEdit = () => editState
const getNull = () => null

export function useCopyEditState() {
  return useSyncExternalStore(subscribeEdit, getEdit, getNull)
}

// Returns `data` with the CMS copy edits for page `copyId` applied. Inside the
// visual editor it also returns the field list, with the text tagged.
export function useSiteCopy(copyId, data) {
  const live = useSyncExternalStore(subscribeLive, getLive, getNull)
  const edit = useCopyEditState()
  const built = useMemo(() => applyCopy(data, copyId ? publishedCopy.pages?.[copyId] : null), [copyId, data])

  // Once the live copy arrives it replaces the build's copy entirely, so a field
  // reset in the CMS since the build goes back to its original text too.
  const current = useMemo(() => (copyId && live ? applyCopy(data, live[copyId]) : built), [built, copyId, data, live])

  return useMemo(() => {
    if (!edit || edit.page !== copyId) return { config: current, fields: null }
    // The editor sends every saved and unsaved edit, so preview from the original text.
    const { data: tagged, fields } = tagCopy(applyCopy(data, edit.edits))
    return { config: tagged, fields }
  }, [copyId, current, data, edit])
}
