/* global process, window */

// Where the PHP API lives.
// - In the browser on a real site: that same site, so staging calls staging and
//   live calls live (a call to another site is blocked by CORS).
// - In the browser on this computer (localhost): the local PHP server.
// - During the build (no browser): NEXT_PUBLIC_API_BASE_URL.
const CONFIGURED = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8080'
const LOCAL_HOSTS = ['localhost', '127.0.0.1']

export function apiBase() {
  if (typeof window === 'undefined') return CONFIGURED.replace(/\/$/, '')

  if (LOCAL_HOSTS.includes(window.location.hostname)) {
    const local = new URL(LOCAL_HOSTS.includes(new URL(CONFIGURED).hostname) ? CONFIGURED : 'http://127.0.0.1:8080')
    local.hostname = window.location.hostname
    return local.origin
  }

  return window.location.origin
}
