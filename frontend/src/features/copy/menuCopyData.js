import { navMenu } from '@/components/navigation/navigation.data'

// The website's navbar text as editable copy (CMS: Site Copy › Menu).
// Plain data, usable on the server and in the CMS; the hook is in menuCopy.js.

export const MENU_COPY_ID = '/_menu'
export const DEFAULT_HEADER_CTA = 'Get a Free Consultation'
// The CMS shows the menu over this page (any page with the site navbar works).
export const MENU_PREVIEW_PAGE = '/solutions/customer-experience-solutions'

// Stable key per menu section, from its original name ("About Us" -> "aboutUs"),
// so renaming a section in the CMS never changes where its edits are stored.
export function menuKey(label) {
  return label.toLowerCase().replace(/[^a-z0-9]+(.)/g, (match, char) => char.toUpperCase())
}

export const menuCopyData = {
  home: { label: 'Home' },
  ...Object.fromEntries(navMenu.map((group) => [menuKey(group.label), group])),
  button: { label: DEFAULT_HEADER_CTA },
}
