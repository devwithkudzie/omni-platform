'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { adminLogout } from '../services/cmsApi'
import { copyPageTree } from '@/features/landing/pageConfigs'
import './cmsShell.css'

// Admin layout: YashAdmin's design (sidebar with collapsed icon rail and hover
// fly-outs, search header, page title bar), Yamurai OmniContact branding.

const COLLAPSE_KEY = 'omnicontact_cms_sidebar_collapsed'

// Two-tone icons in the template's style (solid shape + 30% layer).
const icons = {
  copy: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path opacity="0.35" d="M6 3h8l5 5v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" fill="currentColor" />
      <path d="M14 3v4a1 1 0 0 0 1 1h4L14 3ZM8 12h8v1.6H8V12Zm0 3.4h6V17H8v-1.6Z" fill="currentColor" />
    </svg>
  ),
  home: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path opacity="0.35" d="M4 10.2 12 3.5l8 6.7V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1v-9.8Z" fill="currentColor" />
      <path d="M12 2.2a1 1 0 0 1 .64.23l9 7.5a1 1 0 0 1-1.28 1.54L12 4.53 3.64 11.47a1 1 0 0 1-1.28-1.54l9-7.5A1 1 0 0 1 12 2.2ZM9.5 15h5v6h-5v-6Z" fill="currentColor" />
    </svg>
  ),
  solutions: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="3" width="8" height="8" rx="2" fill="currentColor" />
      <rect opacity="0.35" x="13" y="3" width="8" height="8" rx="2" fill="currentColor" />
      <rect opacity="0.35" x="3" y="13" width="8" height="8" rx="2" fill="currentColor" />
      <rect x="13" y="13" width="8" height="8" rx="2" fill="currentColor" />
    </svg>
  ),
  industries: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path opacity="0.35" d="M14 9h6a1 1 0 0 1 1 1v11h-7V9Z" fill="currentColor" />
      <path d="M4 3h9a1 1 0 0 1 1 1v17H3V4a1 1 0 0 1 1-1Zm2 3v2h2V6H6Zm4 0v2h2V6h-2Zm-4 4v2h2v-2H6Zm4 0v2h2v-2h-2Zm-4 4v2h2v-2H6Zm4 0v2h2v-2h-2Zm6-2v2h2v-2h-2Zm0 4v2h2v-2h-2Z" fill="currentColor" />
    </svg>
  ),
  menu: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect opacity="0.35" x="2" y="4" width="20" height="16" rx="3" fill="currentColor" />
      <rect x="2" y="4" width="20" height="5" rx="2" fill="currentColor" />
      <rect x="5" y="12" width="8" height="1.8" rx=".9" fill="currentColor" />
      <rect x="5" y="15.5" width="11" height="1.8" rx=".9" fill="currentColor" />
    </svg>
  ),
  settings: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path opacity="0.35" d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5l-8-3Z" fill="currentColor" />
      <path d="M12 7a3 3 0 0 0-3 3v1.2a1.5 1.5 0 0 0-1 1.4V16a1.5 1.5 0 0 0 1.5 1.5h5A1.5 1.5 0 0 0 16 16v-3.4a1.5 1.5 0 0 0-1-1.4V10a3 3 0 0 0-3-3Zm-1.5 3a1.5 1.5 0 0 1 3 0v1h-3v-1Z" fill="currentColor" />
    </svg>
  ),
  users: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path opacity="0.35" d="M19 7h-1.5V5.5a1 1 0 1 0-2 0V7H14a1 1 0 1 0 0 2h1.5v1.5a1 1 0 1 0 2 0V9H19a1 1 0 1 0 0-2ZM9 11a4 4 0 1 1 0-8 4 4 0 0 1 0 8Z" fill="currentColor" />
      <path d="M1.5 20.2C1.9 15.4 5.3 13 9 13c3.8 0 7.2 2.3 7.5 7.2 0 .2 0 .8-.8.8H2.3c-.3 0-.8-.5-.8-.8Z" fill="currentColor" />
    </svg>
  ),
}

// Site Copy pages (arranged like the website's menu) as sidebar items.
function toNavItem(node) {
  if (node.children) return { label: node.label, children: node.children.map(toNavItem) }
  return { label: node.label, copyId: node.copyId, href: `/admin/copy?page=${encodeURIComponent(node.copyId)}` }
}

const siteIcons = { Home: icons.home, 'Our Solutions': icons.solutions, Industries: icons.industries, Menu: icons.menu }

function navFor(admin) {
  const isSuperAdmin = admin?.role === 'super_admin'
  return [
    { title: 'Website' },
    // The website's pages are the main items (arranged like the site's menu).
    ...copyPageTree().map((node) => ({ ...toNavItem(node), icon: siteIcons[node.label] || icons.copy })),
    { title: 'Administration' },
    // Everyone manages their own password and two-factor; only super admins manage people.
    { label: 'Settings', href: '/admin/settings', icon: icons.settings },
    ...(isSuperAdmin ? [{ label: 'Users', href: '/admin/users', icon: icons.users }] : []),
  ]
}

function isCurrent(pathname, href) {
  if (!pathname) return false
  const path = pathname.replace(/\/$/, '')
  return path === href || (href !== '/admin/blogs' && path.startsWith(`${href}/`))
}

// True when this item (or anything under it) is the page being viewed.
function containsActive(item, pathname, copyPage) {
  if (item.copyId) return item.copyId === copyPage
  if (item.href && isCurrent(pathname, item.href)) return true
  return Boolean(item.children?.some((child) => containsActive(child, pathname, copyPage)))
}

// Labels of the open branch, top level first, e.g. ['Site Copy', 'Industries'].
function activeBranch(items, pathname, copyPage) {
  for (const item of items) {
    if (item.children && containsActive(item, pathname, copyPage)) {
      return [item.label, ...activeBranch(item.children, pathname, copyPage)]
    }
  }
  return []
}

function initials(admin) {
  const source = (admin?.name || admin?.email || '?').trim()
  const parts = source.split(/[\s@.]+/).filter(Boolean)
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || '?'
}

function Chevrons() {
  return (
    <svg width="21" height="20" viewBox="0 0 21 20" fill="none" aria-hidden="true">
      <path d="M10.75 5.59a.83.83 0 0 0-1.18-1.18l-5 5a.83.83 0 0 0-.03 1.15l4.59 5a.83.83 0 0 0 1.23-1.13L6.31 10.03l4.44-4.44Z" fill="#2c3280" />
      <path opacity="0.3" d="M16.58 5.59a.83.83 0 0 0-1.18-1.18l-5 5a.83.83 0 0 0-.03 1.15l4.59 5a.83.83 0 0 0 1.23-1.13l-4.05-4.4 4.44-4.44Z" fill="#2c3280" />
    </svg>
  )
}

// On the Site Copy editor, pass copyPage (the page being edited) and
// onCopyPageSelect so picking a page in the sidebar switches the editor in place.
// breadcrumbs: extra trail after the title (e.g. ['Industries', 'Education Services']).
// headerTools: page controls shown on the right of the header.
export default function CmsShell({
  admin,
  title,
  subtitle,
  actions,
  children,
  copyPage,
  onCopyPageSelect,
  breadcrumbs = [],
  headerTools,
}) {
  const router = useRouter()
  const pathname = usePathname()
  const nav = useMemo(() => navFor(admin), [admin])
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const profileRef = useRef(null)

  // Open branch of the menu: one item open per level, like the template's accordion.
  const [openPath, setOpenPath] = useState(() => activeBranch(nav, pathname, copyPage))
  useEffect(() => {
    const branch = activeBranch(nav, pathname, copyPage)
    if (branch.length) setOpenPath(branch)
  }, [copyPage, nav, pathname])

  function toggleBranch(level, label) {
    setOpenPath((path) => (path[level] === label ? path.slice(0, level) : [...path.slice(0, level), label]))
  }

  // Returns true when the editor handled it (no navigation needed).
  function pickCopyPage(item) {
    if (!item.copyId || !onCopyPageSelect) return false
    onCopyPageSelect(item.copyId)
    setMobileOpen(false)
    return true
  }

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(COLLAPSE_KEY) === '1')
    } catch {
      // Storage blocked: start expanded.
    }
  }, [])

  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!profileOpen) return undefined
    const close = (event) => {
      if (!profileRef.current?.contains(event.target)) setProfileOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [profileOpen])

  function toggleSidebar() {
    if (window.matchMedia('(max-width: 1023px)').matches) {
      setMobileOpen((open) => !open)
      return
    }
    setCollapsed((value) => {
      try {
        localStorage.setItem(COLLAPSE_KEY, value ? '0' : '1')
      } catch {
        // Not remembered; fine.
      }
      return !value
    })
  }

  async function handleLogout() {
    await adminLogout().catch(() => {})
    router.push('/admin/login')
  }

  function renderLeaf(item, className) {
    const active = containsActive(item, pathname, copyPage)
    const classes = [className, active ? 'is-active' : ''].filter(Boolean).join(' ')
    return (
      <Link
        href={item.href}
        className={classes || undefined}
        aria-current={active ? 'page' : undefined}
        onClick={(event) => {
          if (pickCopyPage(item)) event.preventDefault()
        }}
      >
        {item.label}
      </Link>
    )
  }

  // Expanded sidebar: nested accordion, one branch open per level.
  function renderSubmenu(items, level) {
    return (
      <ul className={`ya-submenu ya-submenu--level-${level}`}>
        {items.map((child) => {
          if (!child.children) return <li key={child.href}>{renderLeaf(child)}</li>
          const open = openPath[level] === child.label
          const active = containsActive(child, pathname, copyPage)
          return (
            <li key={child.label} className={`ya-submenu__group${open ? ' is-open' : ''}${active ? ' is-active' : ''}`}>
              <button type="button" className="ya-submenu__toggle" aria-expanded={open} onClick={() => toggleBranch(level, child.label)}>
                <span>{child.label}</span>
                <span className="ya-menu__arrow" aria-hidden="true" />
              </button>
              {open && renderSubmenu(child.children, level + 1)}
            </li>
          )
        })}
      </ul>
    )
  }

  // Collapsed rail: hover fly-outs, with a second fly-out for nested groups.
  function renderFlyout(items) {
    return (
      <ul className="ya-flyout">
        {items.map((child) =>
          child.children ? (
            <li key={child.label} className="ya-flyout__group">
              <span className="ya-flyout__group-label">{child.label}</span>
              {renderFlyout(child.children)}
            </li>
          ) : (
            <li key={child.href}>{renderLeaf(child)}</li>
          ),
        )}
      </ul>
    )
  }

  const year = new Date().getFullYear()

  return (
    <div className={`ya${collapsed ? ' is-collapsed' : ''}${mobileOpen ? ' is-mobile-open' : ''}`}>
      <div className="ya-brand">
        <Link href="/admin/copy" className="ya-brand__logo" aria-label="Yamurai OmniContact CMS">
          <img src="/logo.png" alt="Yamurai OmniContact" className="ya-brand__full" />
          <img src="/admin/yamurai-mark.png" alt="" className="ya-brand__mark" />
        </Link>
        <button
          type="button"
          className="ya-toggle"
          onClick={toggleSidebar}
          aria-label={collapsed ? 'Expand menu' : 'Collapse menu'}
          aria-expanded={!collapsed}
        >
          <Chevrons />
        </button>
      </div>

      <header className="ya-header">
        <div className="ya-header__titles">
          <h1 className="ya-sr-only">{title}</h1>
          <ol className="ya-breadcrumb" aria-label="Breadcrumb">
            <li>
              <Link href="/admin">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                </svg>
                Home
              </Link>
            </li>
            {[title, ...breadcrumbs].map((crumb, index, all) => (
              <li key={`${index}-${crumb}`} aria-current={index === all.length - 1 ? 'page' : undefined} title={crumb}>
                <span aria-hidden="true" className="ya-breadcrumb__sep">/</span>
                <span className="ya-breadcrumb__text">{crumb}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="ya-header__right">
          {headerTools}
          <a href="/" target="_blank" rel="noreferrer" className="ya-icon-btn" aria-label="View website" title="View website">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle opacity="0.3" cx="12" cy="12" r="9" fill="currentColor" />
              <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm6.9 8h-3a14 14 0 0 0-1.3-5.4A7 7 0 0 1 18.9 11ZM12 5.1c.8 1 1.7 3 1.9 5.9h-3.8c.2-2.9 1.1-4.9 1.9-5.9ZM9.4 5.6A14 14 0 0 0 8.1 11h-3a7 7 0 0 1 4.3-5.4ZM5.1 13h3a14 14 0 0 0 1.3 5.4A7 7 0 0 1 5.1 13Zm6.9 5.9c-.8-1-1.7-3-1.9-5.9h3.8c-.2 2.9-1.1 4.9-1.9 5.9Zm2.6-.5a14 14 0 0 0 1.3-5.4h3a7 7 0 0 1-4.3 5.4Z" fill="currentColor" />
            </svg>
          </a>
          <div className="ya-profile" ref={profileRef}>
            <button
              type="button"
              className="ya-avatar"
              onClick={() => setProfileOpen((open) => !open)}
              aria-haspopup="menu"
              aria-expanded={profileOpen}
              aria-label="Account menu"
            >
              {initials(admin)}
            </button>
            {profileOpen && (
              <div className="ya-profile__menu" role="menu">
                <div className="ya-profile__who">
                  <strong>{admin?.name || admin?.email || 'Signed in'}</strong>
                  <span>{admin?.role ? admin.role.replace('_', ' ') : ''}</span>
                </div>
                <a href="/" target="_blank" rel="noreferrer" role="menuitem">
                  View website
                </a>
                <button type="button" role="menuitem" className="ya-danger" onClick={handleLogout}>
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <aside className="ya-sidebar" aria-label="CMS menu">
        <ul className="ya-menu">
          {nav.map((item) => {
            if (item.title) {
              return (
                <li key={`title-${item.title}`} className="ya-menu__title">
                  {item.title}
                </li>
              )
            }

            const open = openPath[0] === item.label
            const active = containsActive(item, pathname, copyPage)
            return (
              <li key={item.label} className={`ya-menu__item${open ? ' is-open' : ''}${active ? ' is-active' : ''}`}>
                {item.children ? (
                  <button type="button" className="ya-menu__link" aria-expanded={open} onClick={() => toggleBranch(0, item.label)}>
                    <span className="ya-menu__icon">{item.icon}</span>
                    <span className="ya-menu__text">{item.label}</span>
                    <span className="ya-menu__arrow" aria-hidden="true" />
                  </button>
                ) : (
                  <Link
                    href={item.href}
                    className="ya-menu__link"
                    aria-current={active ? 'page' : undefined}
                    onClick={(event) => {
                      if (pickCopyPage(item)) event.preventDefault()
                    }}
                  >
                    <span className="ya-menu__icon">{item.icon}</span>
                    <span className="ya-menu__text">{item.label}</span>
                  </Link>
                )}
                {item.children && open && renderSubmenu(item.children, 1)}
                {item.children ? (
                  renderFlyout(item.children)
                ) : (
                  <div className="ya-flyout" aria-hidden="true">
                    <Link
                      href={item.href}
                      className="ya-flyout__label"
                      tabIndex={-1}
                      onClick={(event) => {
                        if (pickCopyPage(item)) event.preventDefault()
                      }}
                    >
                      {item.label}
                    </Link>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
        <div className="ya-sidebar__footer">
          <a href="/" target="_blank" rel="noreferrer" className="ya-sidebar__cta" aria-label="View website">
            <span>View website</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M7 17 17 7M9 7h8v8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
        </div>
      </aside>
      <div className="ya-overlay" onClick={() => setMobileOpen(false)} aria-hidden="true" />

      <div className="ya-content">
        <main className="ya-container">
          {(subtitle || actions) && (
            <div className="ya-intro">
              {subtitle ? <p>{subtitle}</p> : <span />}
              {actions}
            </div>
          )}
          {children}
        </main>

        <footer className="ya-footer">
          Copyright © {year} <a href="/">Yamurai OmniContact</a>
        </footer>
      </div>
    </div>
  )
}
