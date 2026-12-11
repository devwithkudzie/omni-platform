import { buildCategoryLanding, buildServiceLanding } from '@/features/landing/buildLanding'
import { customLandings } from '@/features/landing/custom'
import { industryIndexPage, industryPages } from '@/features/industries/data/industries'
import { solutionCategoryPages, solutionChildList } from '@/features/solutions/data/solutions'
import { navMenu } from '@/components/navigation/navigation.data'
import { MENU_COPY_ID, MENU_PREVIEW_PAGE, menuCopyData } from '@/features/copy/menuCopyData'
import { HOME_COPY_ID, homeContent } from '@/features/home/data/homeContent'
import { CONTACT_COPY_ID, contactCopy } from '@/features/public-pages/data/pages'

// The LandingPage config for every page built on the shared landing layout.
// The website and the CMS "Site Copy" editor both use these, so the fields an
// editor sees are exactly the text the page shows. Each page's copy id is its URL.

// LandingPage falls back to these headings when a config leaves them out.
// Writing them into the config keeps the page the same and makes them editable.
function withLandingDefaults(config) {
  const result = { ...config }
  if (result.process && !result.process.eyebrow) result.process = { ...result.process, eyebrow: 'How it works' }
  if (result.results && !result.results.cta) result.results = { ...result.results, cta: { label: 'Get a Free Consultation' } }
  if (result.logos !== false) {
    result.logos = {
      ...(result.logos || {}),
      eyebrow: result.logos?.eyebrow || 'Who we work with',
      heading: result.logos?.heading || 'Trusted by Growing Businesses',
    }
  }
  if (result.faq?.items?.length) {
    result.faq = {
      ...result.faq,
      eyebrow: result.faq.eyebrow || 'Frequently asked questions',
      heading: result.faq.heading || 'Got Questions? We’ve Got Answers.',
    }
  }
  return result
}

export function solutionChildConfig(page, options = {}) {
  const buildCustom = customLandings[page.slug]
  return withLandingDefaults(buildCustom ? buildCustom(page) : buildServiceLanding(page, options))
}

export function solutionCategoryConfig(page, options = {}) {
  return withLandingDefaults(buildCategoryLanding(page, options))
}

export function industryConfig(page) {
  const related = Object.values(industryPages)
    .filter((item) => item.slug !== page.slug)
    .slice(0, 3)
    .map((item) => ({ title: item.title, href: item.href }))

  return solutionChildConfig(
    { ...page, focusLabel: 'Capability' },
    {
      breadcrumbs: [{ label: 'Industries', href: '/industries' }, { label: page.title }],
      related,
      relatedEyebrow: 'Related industries',
      relatedHeading: 'Other sectors we support',
      relatedLabel: 'Related industry',
    },
  )
}

export function industryIndexConfig(page = industryIndexPage) {
  return solutionCategoryConfig(page, { breadcrumbs: [{ label: 'Industries' }], cardLabel: 'Industry' })
}

export const solutionCategoryCopyId = (slug) => `/solutions/${slug}`

// Every editable landing page, grouped for the CMS page picker.
export function landingCopyPages() {
  const categories = Object.entries(solutionCategoryPages).map(([slug, page]) => ({
    id: solutionCategoryCopyId(slug),
    label: page.title,
    group: 'Solution categories',
    build: () => solutionCategoryConfig(page),
  }))

  const services = solutionChildList.map((page) => ({
    id: page.href,
    label: page.title,
    group: page.parentTitle || 'Services',
    build: () => solutionChildConfig(page),
  }))

  const industries = [
    { id: '/industries', label: 'Industries overview', group: 'Industries', build: () => industryIndexConfig() },
    ...Object.values(industryPages).map((page) => ({
      id: page.href,
      label: page.title,
      group: 'Industries',
      build: () => industryConfig(page),
    })),
  ]

  return [...categories, ...services, ...industries]
}

// The editable pages arranged like the website's own menu
// (components/navigation/navigation.data.js), with the same section names, labels
// and order, so editors find a page where visitors do. Pages that are not in the
// menu are left out of the CMS for now.
// Returns [{ label, children: [{ label, copyId } | { label, children }] }]
export function copyPageTree() {
  const known = new Set(landingCopyPages().map((page) => page.id))
  const used = new Set()

  const tree = []
  for (const section of navMenu) {
    const children = []
    const add = (label, href) => {
      const id = (href || '').replace(/\/$/, '')
      // Menu items that point at a page already listed (e.g. two menu labels for
      // one page) appear once, under the first label.
      if (!known.has(id) || used.has(id)) return
      used.add(id)
      children.push({ label, copyId: id })
    }
    if (section.overviewHref) add(section.overviewLabel || `${section.label} Overview`, section.overviewHref)
    for (const item of section.items) add(item.label, item.href)
    if (children.length) tree.push({ label: section.label, children })
  }

  // The site-wide navbar text (Menu) is hidden from the CMS for now; set
  // SHOW_MENU_IN_CMS to true to list it after the pages again.
  // Same order as the website's top menu: Home, sections, then Contact Us.
  const pages = [{ label: 'Home', copyId: HOME_COPY_ID }, ...tree, { label: 'Contact Us', copyId: CONTACT_COPY_ID }]
  return SHOW_MENU_IN_CMS ? [...pages, { label: 'Menu', copyId: MENU_COPY_ID }] : pages
}

export const SHOW_MENU_IN_CMS = false

// The home page as an editable page for the CMS.
export const homeCopyPage = {
  id: HOME_COPY_ID,
  label: 'Home',
  group: 'Home',
  build: () => homeContent,
}

// The contact page as an editable page for the CMS.
export const contactCopyPage = {
  id: CONTACT_COPY_ID,
  label: 'Contact Us',
  group: 'Contact Us',
  build: () => contactCopy,
}

// The navbar text as an editable page for the CMS; previewed over a normal page.
export const menuCopyPage = {
  id: MENU_COPY_ID,
  label: 'Menu',
  group: 'Site',
  preview: MENU_PREVIEW_PAGE,
  livePage: '/',
  build: () => menuCopyData,
}

// Labels from the top of the tree down to a page, e.g. ['Solutions', 'ARAMS School Management'].
export function copyPageTrail(copyId) {
  const find = (items, trail) => {
    for (const item of items) {
      if (item.copyId === copyId) return [...trail, item.label]
      if (item.children) {
        const found = find(item.children, [...trail, item.label])
        if (found) return found
      }
    }
    return null
  }
  return find(copyPageTree(), []) || []
}
