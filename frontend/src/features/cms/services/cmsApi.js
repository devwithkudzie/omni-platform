/* global window, localStorage */
import { apiBase } from '@/lib/api/apiBase'

const TOKEN_KEY = 'omnicontact_cms_token'

function getToken() {
  if (typeof window === 'undefined') return ''
  return localStorage.getItem(TOKEN_KEY) || ''
}

export function clearCmsToken() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(TOKEN_KEY)
  }
}

async function parseResponse(response) {
  const payload = await response.json().catch(() => null)

  if (!response.ok || payload?.ok === false) {
    const message = payload?.error?.message || payload?.error || payload?.message || 'The CMS request failed.'
    const error = new Error(message)
    error.status = response.status
    error.payload = payload
    throw error
  }

  return payload?.data ?? payload
}

async function apiRequest(path, options = {}) {
  const token = getToken()
  const headers = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  }

  const response = await fetch(`${apiBase()}${path}`, {
    cache: 'no-store',
    ...options,
    headers,
  })

  return parseResponse(response)
}

// Sign-in returns either a session ({ stage: 'done', token, admin }) or the next
// step ({ stage: 'change_password' | 'mfa_setup' | 'mfa', challenge, admin }).
function keepSession(data) {
  if (data?.token && typeof window !== 'undefined') {
    localStorage.setItem(TOKEN_KEY, data.token)
  }
  return data
}

export async function adminLogin(email, password, remember = true) {
  return keepSession(
    await apiRequest('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, remember }),
    }),
  )
}

export async function setFirstPassword(challenge, newPassword) {
  return keepSession(
    await apiRequest('/api/v1/auth/first-password', { method: 'POST', body: JSON.stringify({ challenge, newPassword }) }),
  )
}

export function startLoginMfaSetup(challenge) {
  return apiRequest('/api/v1/auth/mfa/setup', { method: 'POST', body: JSON.stringify({ challenge }) })
}

export async function confirmLoginMfa(challenge, code) {
  return keepSession(await apiRequest('/api/v1/auth/mfa/confirm', { method: 'POST', body: JSON.stringify({ challenge, code }) }))
}

export async function verifyLoginMfa(challenge, code) {
  return keepSession(await apiRequest('/api/v1/auth/mfa/verify', { method: 'POST', body: JSON.stringify({ challenge, code }) }))
}

// Administration › Settings (own account). Password and two-factor changes
// return a fresh session token: other sessions are signed out.
export async function fetchAccount() {
  const data = await apiRequest('/api/v1/account')
  return data.admin
}

export function updateAccount(payload) {
  return apiRequest('/api/v1/account', { method: 'PUT', body: JSON.stringify(payload) })
}

export async function changePassword(currentPassword, newPassword) {
  return keepSession(
    await apiRequest('/api/v1/account/password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) }),
  )
}

export function startAccountMfaSetup() {
  return apiRequest('/api/v1/account/mfa/setup', { method: 'POST', body: '{}' })
}

export async function confirmAccountMfa(code) {
  return keepSession(await apiRequest('/api/v1/account/mfa/confirm', { method: 'POST', body: JSON.stringify({ code }) }))
}

export async function disableAccountMfa(password) {
  return keepSession(await apiRequest('/api/v1/account/mfa/disable', { method: 'POST', body: JSON.stringify({ password }) }))
}

export async function adminLogout() {
  clearCmsToken()
  return { success: true }
}

export async function fetchCurrentAdmin() {
  const data = await apiRequest('/api/v1/auth/me')
  return data.admin
}

export async function fetchAdminBlogs() {
  const data = await apiRequest('/api/v1/admin/posts')
  return data.posts || []
}

export function createAdminBlog(payload) {
  return apiRequest('/api/v1/admin/posts', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateAdminBlog(id, payload) {
  return apiRequest(`/api/v1/admin/posts/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function deleteAdminBlog(id) {
  return apiRequest(`/api/v1/admin/posts/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export function approveBlog(id, action) {
  return apiRequest(`/api/v1/admin/posts/${encodeURIComponent(id)}/approval`, {
    method: 'POST',
    body: JSON.stringify({ action }),
  })
}

export async function uploadBlogImage(file) {
  const formData = new FormData()
  formData.append('image', file)

  const data = await apiRequest('/api/v1/admin/media', {
    method: 'POST',
    body: formData,
  })

  return data
}

export async function fetchUsers() {
  const data = await apiRequest('/api/v1/admin/users')
  return data.users || []
}

export function createUser(payload) {
  return apiRequest('/api/v1/admin/users', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateUser(id, payload) {
  return apiRequest(`/api/v1/admin/users/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

// Returns { temporaryPassword } to give the person; they must change it at first sign-in.
export function resetUserPassword(id) {
  return apiRequest(`/api/v1/admin/users/${encodeURIComponent(id)}/reset-password`, { method: 'POST', body: '{}' })
}

export function resetUserMfa(id) {
  return apiRequest(`/api/v1/admin/users/${encodeURIComponent(id)}/reset-mfa`, { method: 'POST', body: '{}' })
}

export function deleteUser(id) {
  return apiRequest(`/api/v1/admin/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export function fetchSocialDashboard() {
  return apiRequest('/api/v1/admin/social/dashboard')
}

export function checkSocialNames(names) {
  return apiRequest('/api/v1/admin/social/check-names', {
    method: 'POST',
    body: JSON.stringify({ names }),
  })
}

export function fetchSiteCopy() {
  return apiRequest('/api/v1/admin/copy')
}

export function saveSiteCopy(page, changes) {
  return apiRequest('/api/v1/admin/copy', {
    method: 'PUT',
    body: JSON.stringify({ page, changes }),
  })
}

// A replacement website picture; returns { url, width, height }.
export function uploadCopyImage(file) {
  const formData = new FormData()
  formData.append('image', file)
  return apiRequest('/api/v1/admin/copy/image', { method: 'POST', body: formData })
}
