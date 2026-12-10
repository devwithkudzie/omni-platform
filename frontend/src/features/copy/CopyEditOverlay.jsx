'use client'

import { useEffect, useState } from 'react'
import { findMarkers, imageFieldIndex } from './copyFields'
import { EDIT_MESSAGE } from './useSiteCopy'

// Runs inside the CMS visual editor's preview frame. Outlines editable text on
// hover and tells the editor which field was clicked. It never changes the
// page's DOM: text is located through the invisible field markers.

// A picture's box on the page and how it fills it, so the CMS can show the
// crop and recommend a size. Measured in page (CSS) pixels.
function frameOf(image) {
  if (!image) return null
  const rect = image.getBoundingClientRect()
  const style = getComputedStyle(image)
  return { width: Math.round(rect.width), height: Math.round(rect.height), fit: style.objectFit, position: style.objectPosition }
}

// A tagged picture at this point, even under decorative layers (gradients, arcs).
function imageAtPoint(x, y) {
  for (const element of document.elementsFromPoint(x, y)) {
    if (element instanceof HTMLImageElement) {
      const index = imageFieldIndex(element.getAttribute('src'))
      if (index !== null) return { index, rect: element.getBoundingClientRect(), image: element }
    }
  }
  return null
}

function markerFromPoint(x, y, target) {
  // Inputs: their placeholder is the editable text.
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
    const marker = findMarkers(target.placeholder)[0]
    if (marker) return { index: marker.index, rect: target.getBoundingClientRect() }
  }

  const caret = document.caretRangeFromPoint?.(x, y)
  const node = caret?.startContainer
  if (node?.nodeType === Node.TEXT_NODE) {
    const markers = findMarkers(node.data)
    // A marker ends its string, so the clicked string's marker is the first after the caret.
    const marker = markers.find((item) => item.end > caret.startOffset) || markers[markers.length - 1]
    if (marker) {
      const start = markers.filter((item) => item.end <= marker.at).pop()?.end || 0
      const range = document.createRange()
      range.setStart(node, start)
      range.setEnd(node, marker.at)
      const rect = range.getBoundingClientRect()
      if (rect.width && rect.height && x >= rect.left - 6 && x <= rect.right + 6 && y >= rect.top - 6 && y <= rect.bottom + 6) {
        return { index: marker.index, rect }
      }
    }
  }

  // A picture (when no text was clicked).
  const picture = imageAtPoint(x, y)
  if (picture) return picture

  // Clicked an icon or the padding of a button or card: walk up to the nearest
  // element holding exactly one piece of editable text.
  let element = target instanceof Element ? target : null
  for (let depth = 0; element && element !== document.body && depth < 5; depth += 1) {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
    const found = []
    while (walker.nextNode() && found.length < 2) found.push(...findMarkers(walker.currentNode.data))
    if (found.length === 1) return { index: found[0].index, rect: element.getBoundingClientRect() }
    if (found.length > 1) break
    element = element.parentElement
  }
  return null
}

function rectOfField(index) {
  for (const image of document.querySelectorAll('img[src*="#cms-field-"]')) {
    if (imageFieldIndex(image.getAttribute('src')) === index) {
      const rect = image.getBoundingClientRect()
      if (rect.width && rect.height) return rect
    }
  }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const node = walker.currentNode
    const markers = findMarkers(node.data)
    const marker = markers.find((item) => item.index === index)
    if (marker) {
      const start = markers.filter((item) => item.end <= marker.at).pop()?.end || 0
      const range = document.createRange()
      range.setStart(node, start)
      range.setEnd(node, marker.at)
      const rect = range.getBoundingClientRect()
      if (rect.width && rect.height) return rect
    }
  }
  for (const input of document.querySelectorAll('input[placeholder], textarea[placeholder]')) {
    if (findMarkers(input.placeholder).some((item) => item.index === index)) return input.getBoundingClientRect()
  }
  return null
}

function Box({ rect, label, tone }) {
  if (!rect) return null
  const pad = 4
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        left: rect.left - pad,
        top: rect.top - pad,
        width: rect.width + pad * 2,
        height: rect.height + pad * 2,
        border: `2px ${tone === 'selected' ? 'solid' : 'dashed'} #e82830`,
        borderRadius: 6,
        background: tone === 'selected' ? 'rgba(232, 40, 48, 0.08)' : 'rgba(232, 40, 48, 0.04)',
        pointerEvents: 'none',
        zIndex: 2147483646,
      }}
    >
      {label && (
        <span
          style={{
            position: 'absolute',
            left: -2,
            bottom: '100%',
            marginBottom: 2,
            padding: '2px 8px',
            borderRadius: 4,
            background: '#e82830',
            color: '#fff',
            font: '600 11px/1.6 Inter, Arial, sans-serif',
            whiteSpace: 'nowrap',
          }}
        >
          {label}
        </span>
      )}
    </div>
  )
}

export default function CopyEditOverlay({ fields, mode, selected }) {
  const [hover, setHover] = useState(null)
  const [selectedRect, setSelectedRect] = useState(null)
  const editing = mode !== 'browse'

  useEffect(() => {
    const post = (message) => window.parent.postMessage({ type: `${EDIT_MESSAGE}:${message.kind}`, ...message }, window.location.origin)

    function onMove(event) {
      if (!editing) return setHover(null)
      const hit = markerFromPoint(event.clientX, event.clientY, event.target)
      setHover(hit && fields[hit.index] ? { rect: hit.rect, field: fields[hit.index] } : null)
    }

    function onClick(event) {
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null
      // Stay on this page inside the editor; only in-page anchors may move.
      if (link && !link.getAttribute('href').startsWith('#')) event.preventDefault()
      if (!editing) return
      const hit = markerFromPoint(event.clientX, event.clientY, event.target)
      event.preventDefault()
      event.stopPropagation()
      if (hit && fields[hit.index]) post({ kind: 'select', path: fields[hit.index].path, frame: frameOf(hit.image) })
    }

    function onSubmit(event) {
      event.preventDefault()
      event.stopPropagation()
    }

    function onScroll() {
      setHover(null)
    }

    document.addEventListener('mousemove', onMove, true)
    document.addEventListener('click', onClick, true)
    document.addEventListener('submit', onSubmit, true)
    window.addEventListener('scroll', onScroll, true)
    document.documentElement.style.cursor = editing ? 'pointer' : ''
    return () => {
      document.removeEventListener('mousemove', onMove, true)
      document.removeEventListener('click', onClick, true)
      document.removeEventListener('submit', onSubmit, true)
      window.removeEventListener('scroll', onScroll, true)
      document.documentElement.style.cursor = ''
    }
  }, [editing, fields])

  // Keep the selected field outlined (and in view) as the page re-renders or scrolls.
  useEffect(() => {
    if (!selected) {
      setSelectedRect(null)
      return undefined
    }
    const index = fields.findIndex((field) => field.path === selected)
    const update = () => setSelectedRect(index >= 0 ? rectOfField(index) : null)
    update()
    const rect = index >= 0 ? rectOfField(index) : null
    if (rect && (rect.top < 80 || rect.bottom > window.innerHeight - 40)) {
      window.scrollBy({ top: rect.top - window.innerHeight / 3, behavior: 'smooth' })
    }
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)
    const timer = setInterval(update, 500)
    return () => {
      window.removeEventListener('scroll', update, true)
      window.removeEventListener('resize', update)
      clearInterval(timer)
    }
  }, [fields, selected])

  return (
    <>
      {/* The editor preview leaves out the site footer (not editable here). */}
      <style>{'footer.hf { display: none !important; }'}</style>
      {hover && hover.field.path !== selected && (
        <Box rect={hover.rect} label={`${hover.field.section} › ${hover.field.label}`} tone="hover" />
      )}
      {selectedRect && <Box rect={selectedRect} tone="selected" />}
    </>
  )
}
