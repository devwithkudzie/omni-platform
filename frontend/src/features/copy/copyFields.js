// Turns a page's content (plain data) into a list of editable text fields, and
// applies saved CMS edits back onto it. A field is addressed by its path in the
// data, e.g. "hero.subtitle" or "faq.items.2.answer".

// Keys whose values are links, images, settings or values that other systems
// depend on (Zoho form values, lead sources, assessment ids), never copy.
const SKIP_KEYS = new Set([
  'action', 'assessment', 'badge', 'categorySlug', 'default', 'goal', 'href', 'icon', 'id', 'image',
  'images', 'imagePosition', 'kind', 'key', 'name', 'options', 'parentHref', 'poster', 'privacyHref',
  'redirect', 'required', 'slug', 'source', 'src', 'tone', 'type', 'value', 'variant', 'video', 'widget',
  'zoho',
])

const SECTION_LABELS = {
  hero: 'Top banner',
  form: 'Enquiry form',
  challenge: 'The challenge',
  solution: 'Overview',
  included: 'What’s included',
  features: 'Features',
  spotlight: 'Spotlight',
  extra: 'Extra section',
  process: 'How we work',
  results: 'Why OmniContact',
  related: 'Related pages',
  logos: 'Client logos',
  solutions: 'Our solutions',
  why: 'Why Yamurai OmniContact',
  impact: 'Our impact',
  testimonials: 'Client testimonials',
  healthCheck: 'Free assessment',
  insights: 'Insights',
  faq: 'FAQs',
  final: 'Final call to action',
  cta: 'Next step banner',
}

const PART_LABELS = {
  titleLead: 'Title',
  titleAccent: 'Title (highlighted part)',
  subtitle: 'Subtitle',
  eyebrow: 'Small label above heading',
  heading: 'Heading',
  intro: 'Intro',
  body: 'Text',
  text: 'Text',
  title: 'Title',
  label: 'Label',
  lead: 'Lead-in text',
  button: 'Button',
  placeholder: 'Placeholder',
  privacy: 'Privacy note',
  desc: 'Description',
  overviewLabel: 'Overview link',
  titleLines: 'Title line',
  lede: 'Intro',
  primaryButton: 'Main button',
  secondaryButton: 'Second button',
  card: 'Card',
  points: 'Point',
  stats: 'Figure',
  tagline: 'Tagline',
  listHeading: 'List heading',
  readMore: 'Read more link',
  quote: 'Quote',
  company: 'Company',
  cardText: 'Card text',
  outcome: 'Description',
  question: 'Question',
  answer: 'Answer',
  primary: 'Main button',
  secondary: 'Second button',
  alt: 'Alternative link',
  cta: 'Button',
  breadcrumbs: 'Breadcrumb',
  benefits: 'Benefit',
  metrics: 'Figure',
  pillars: 'Item',
  items: 'Item',
  cards: 'Card',
  note: 'Note',
  consent: 'Consent note',
  bullets: 'Bullet point',
  steps: 'Step',
  promises: 'Promise',
  fields: 'Form field',
  intents: 'Form option',
}

function isCopy(text) {
  return /[A-Za-z]/.test(text) && !/^(\/|#|https?:|mailto:|tel:)/.test(text.trim())
}

function humanize(key) {
  return key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase())
}

function partLabel(section, parts) {
  const words = []
  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i]
    const previous = words[words.length - 1]
    if (/^\d+$/.test(part)) {
      // Numbers are list positions, e.g. "Step 2". A pair like ["Title", "Text"]
      // inside a list item reads as its title or text.
      if (previous && !/\d$/.test(previous)) {
        words[words.length - 1] = `${previous} ${Number(part) + 1}`
      } else if (section === 'faq') {
        words.push(['Question', 'Answer'][Number(part)] || `Part ${Number(part) + 1}`)
      } else {
        words.push(['Title', 'Text'][Number(part)] || `Part ${Number(part) + 1}`)
      }
    } else if (part === 'items' && previous && /\d$/.test(previous)) {
      words.push('Bullet')
    } else {
      words.push(PART_LABELS[part] || humanize(part))
    }
  }
  return words.join(' › ')
}

// [{ path, text, section, label, long }] in page order.
export function copyFields(data) {
  const fields = []

  function walk(value, parts) {
    if (typeof value === 'string') {
      if (!isCopy(value)) return
      const [section, ...rest] = parts
      fields.push({
        path: parts.join('.'),
        text: value,
        section: SECTION_LABELS[section] || humanize(section),
        label: rest.length ? partLabel(section, rest) : 'Text',
        long: value.length > 90 || value.includes('\n'),
      })
      return
    }
    if (Array.isArray(value)) {
      value.forEach((item, index) => walk(item, [...parts, String(index)]))
      return
    }
    if (value && typeof value === 'object') {
      for (const [key, item] of Object.entries(value)) {
        if (!SKIP_KEYS.has(key)) walk(item, [...parts, key])
      }
    }
  }

  walk(data, [])
  return fields
}

// ---- Pictures ----
// Image addresses in the page content (e.g. hero.image, solutions.items.2.image).
// Icons and certification badges are left alone.
const IMAGE_SKIP_KEYS = new Set(['icon', 'cardIcon', 'badge', 'poster', 'zoho', 'assessment', 'href', 'redirect', 'action'])
const IMAGE_PATTERN = /^(\/|https?:\/\/)[^#\n]+\.(png|jpe?g|webp|gif|svg|avif)(\?[^#]*)?$/i

function pictureLabel(section, rest) {
  if (rest[0] === 'images' && /^\d+$/.test(rest[1] || '')) return `${section === 'logos' ? 'Logo' : 'Picture'} ${Number(rest[1]) + 1}`
  const parts = rest[rest.length - 1] === 'image' ? rest.slice(0, -1) : rest
  return parts.length ? `${partLabel(section, parts)} picture` : 'Picture'
}

export function imageFields(data) {
  const fields = []

  function walk(value, parts) {
    if (typeof value === 'string') {
      if (!IMAGE_PATTERN.test(value)) return
      const [section, ...rest] = parts
      fields.push({
        kind: 'image',
        path: parts.join('.'),
        text: value,
        section: SECTION_LABELS[section] || humanize(section),
        label: pictureLabel(section, rest),
      })
      return
    }
    if (Array.isArray(value)) {
      value.forEach((item, index) => walk(item, [...parts, String(index)]))
      return
    }
    if (value && typeof value === 'object') {
      for (const [key, item] of Object.entries(value)) {
        if (!IMAGE_SKIP_KEYS.has(key)) walk(item, [...parts, key])
      }
    }
  }

  walk(data, [])
  return fields
}

// Everything editable on a page: text first (page order), then pictures.
export function editableFields(data) {
  return [...copyFields(data).map((field) => ({ ...field, kind: 'text' })), ...imageFields(data)]
}

function cloneForWrite(value) {
  if (Array.isArray(value)) return [...value]
  if (value && typeof value === 'object') return { ...value }
  return value
}

// Returns a copy of `data` with each saved edit applied. An edit is skipped when
// the page no longer has the text it was made against (a developer changed or
// moved that field since), so stale edits never land in the wrong place.
export function applyCopy(data, edits) {
  if (!data || !edits) return data
  let result = data
  let changed = false

  for (const [path, edit] of Object.entries(edits)) {
    if (!edit || typeof edit.text !== 'string') continue
    const parts = path.split('.')

    let current = result
    for (const part of parts) current = current?.[part]
    if (typeof current !== 'string' || current === edit.text) continue
    if (edit.original && current !== edit.original) continue

    if (!changed) {
      result = cloneForWrite(result)
      changed = true
    }
    // Copy each object along the path so the original data is never mutated.
    let target = result
    let source = data
    for (let i = 0; i < parts.length - 1; i += 1) {
      source = source?.[parts[i]]
      if (target[parts[i]] === source) target[parts[i]] = cloneForWrite(source)
      target = target[parts[i]]
    }
    target[parts[parts.length - 1]] = edit.text
  }

  return result
}

// ---- Visual editor markers ----
// In the CMS visual editor each editable string gets an invisible marker (zero
// width characters encoding its field number) so a click on the rendered page
// can be traced back to the exact field, even when two fields share wording.
const MARK = '⁠'
const ZERO = '‌'
const ONE = '‍'
const MARKER_PATTERN = /⁠([‌‍]+)⁠/g

function encodeMarker(index) {
  return MARK + index.toString(2).replace(/0/g, ZERO).replace(/1/g, ONE) + MARK
}

// Returns `data` with every editable field tagged with its field number: text
// gets an invisible marker, a picture gets "#cms-field-N" on its address (the
// browser loads the same file). Field numbers follow editableFields().
export function tagCopy(data) {
  const fields = editableFields(data)
  const tags = {}
  fields.forEach((field, index) => {
    tags[field.path] = { text: field.kind === 'image' ? `${field.text}#cms-field-${index}` : field.text + encodeMarker(index) }
  })
  return { data: applyCopy(data, tags), fields }
}

// The field number tagged on a picture's address, or null.
export function imageFieldIndex(src) {
  const match = /#cms-field-(\d+)$/.exec(src || '')
  return match ? Number(match[1]) : null
}

// Field numbers found in a piece of rendered text, with their positions.
export function findMarkers(text) {
  const found = []
  if (!text || !text.includes(MARK)) return found
  for (const match of text.matchAll(MARKER_PATTERN)) {
    const bits = match[1].replace(new RegExp(ZERO, 'g'), '0').replace(new RegExp(ONE, 'g'), '1')
    found.push({ index: parseInt(bits, 2), at: match.index, end: match.index + match[0].length })
  }
  return found
}

// ---- Picture focus ----
// "top" | "center" | "bottom" stored as #focus=… on a picture's address (see
// styles/site.css). Returns '' when the page's own default applies.
export const FOCUS_OPTIONS = [
  { value: 'top', label: 'Top', position: 'center top' },
  { value: 'center', label: 'Centre', position: 'center center' },
  { value: 'bottom', label: 'Bottom', position: 'center bottom' },
]

export function focusOf(src) {
  const match = /#focus=(top|center|bottom)/.exec(src || '')
  return match ? match[1] : ''
}

export function withFocus(src, focus) {
  const base = String(src || '').replace(/#focus=(top|center|bottom)/, '')
  return focus ? `${base}#focus=${focus}` : base
}
