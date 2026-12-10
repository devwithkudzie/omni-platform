'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import CmsShell from './CmsShell'
import CmsPendingAuth from './CmsPendingAuth'
import { createUser, deleteUser, fetchCurrentAdmin, fetchUsers, resetUserMfa, resetUserPassword, updateUser } from '../services/cmsApi'

// Administration › Users (super admins only). New people get a temporary
// password, shown here once, which they must change at first sign-in.

// What each role can do (stored roles: super_admin, manager, author).
const ROLES = [
  { value: 'manager', label: 'Editor', hint: 'Can edit and publish the website copy.' },
  { value: 'author', label: 'Viewer', hint: 'Can look at the website copy but not change it.' },
  { value: 'super_admin', label: 'Super admin', hint: 'Everything, including adding and removing users.' },
]
const roleName = (role) => ROLES.find((item) => item.value === role)?.label || role

const emptyForm = { id: null, name: '', email: '', role: 'manager', mfaRequired: true }

function Badge({ tone, children }) {
  const tones = {
    green: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-800',
    red: 'bg-red-50 text-red-700',
    slate: 'bg-slate-100 text-slate-600',
    blue: 'bg-omni-blue text-white',
  }
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone]}`}>{children}</span>
}

function statusOf(user) {
  if (user.locked) return <Badge tone="red">Locked (too many attempts)</Badge>
  if (user.mustChangePassword) return <Badge tone="amber">Waiting for first sign-in</Badge>
  return <Badge tone="green">Active</Badge>
}

function mfaOf(user) {
  if (user.mfaEnabled) return <Badge tone="green">On</Badge>
  if (user.mfaRequired) return <Badge tone="amber">Required · set up at next sign-in</Badge>
  return <Badge tone="slate">Off</Badge>
}

export default function CmsUsersManager() {
  const router = useRouter()
  const [admin, setAdmin] = useState(null)
  const [users, setUsers] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [handover, setHandover] = useState(null)
  const [copied, setCopied] = useState(false)

  const isEditing = Boolean(form.id)

  useEffect(() => {
    let mounted = true
    async function load() {
      try {
        const me = await fetchCurrentAdmin()
        if (me.role !== 'super_admin') {
          router.push('/admin/settings')
          return
        }
        const list = await fetchUsers()
        if (!mounted) return
        setAdmin(me)
        setUsers(list)
      } catch (err) {
        if (err.status === 401) {
          router.push('/admin/login')
          return
        }
        if (mounted) setError(err.message || 'Unable to load users.')
      } finally {
        if (mounted) setLoading(false)
      }
    }
    load()
    return () => {
      mounted = false
    }
  }, [router])

  async function refresh() {
    setUsers(await fetchUsers())
  }

  function update(name, value) {
    setForm((current) => ({ ...current, [name]: value }))
  }

  function edit(user) {
    setError('')
    setNotice('')
    setForm({ id: user.id, name: user.name || '', email: user.email, role: user.role, mfaRequired: user.mfaRequired })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const payload = { name: form.name, email: form.email, role: form.role, mfaRequired: form.mfaRequired }
      if (isEditing) {
        await updateUser(form.id, payload)
        setNotice(`Saved ${form.name || form.email}.`)
      } else {
        const result = await createUser(payload)
        const data = result?.data ?? result
        setHandover({ name: form.name, email: form.email, password: data.temporaryPassword, isNew: true })
      }
      setForm(emptyForm)
      await refresh()
    } catch (err) {
      setError(err.message || 'Could not save the user.')
    } finally {
      setSaving(false)
    }
  }

  async function newTemporaryPassword(user) {
    if (!window.confirm(`Give ${user.name || user.email} a new temporary password? They will be signed out and must choose a new password at their next sign-in.`)) return
    try {
      const result = await resetUserPassword(user.id)
      const data = result?.data ?? result
      setHandover({ name: user.name, email: user.email, password: data.temporaryPassword, isNew: false })
      await refresh()
    } catch (err) {
      setError(err.message)
    }
  }

  async function resetTwoFactor(user) {
    if (!window.confirm(`Reset two-factor sign-in for ${user.name || user.email}? Use this if they lost their phone. They will be signed out${user.mfaRequired ? ' and set it up again at their next sign-in' : ''}.`)) return
    try {
      await resetUserMfa(user.id)
      setNotice(`Two-factor sign-in reset for ${user.name || user.email}.`)
      await refresh()
    } catch (err) {
      setError(err.message)
    }
  }

  async function remove(user) {
    if (!window.confirm(`Remove ${user.name || user.email}? They will no longer be able to sign in.`)) return
    try {
      await deleteUser(user.id)
      setNotice(`Removed ${user.name || user.email}.`)
      await refresh()
    } catch (err) {
      setError(err.message)
    }
  }

  async function copyHandover() {
    const text = `Yamurai OmniContact CMS\nSign in: ${window.location.origin}/admin/login\nEmail: ${handover.email}\nTemporary password: ${handover.password}\nYou'll be asked to choose your own password when you sign in.`
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  if (loading) return <CmsPendingAuth label="Loading users…" />

  return (
    <CmsShell admin={admin} title="Users">
      {error && <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">{error}</p>}
      {notice && <p className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700" role="status">{notice}</p>}

      {handover && (
        <section className="mb-6 rounded-2xl border-2 border-omni-blue/30 bg-white p-6 shadow-sm" aria-live="polite">
          <h2 className="m-0 text-lg font-semibold text-omni-ink">
            {handover.isNew ? `${handover.name || handover.email} has been added` : `New temporary password for ${handover.name || handover.email}`}
          </h2>
          <p className="mt-1 mb-4 text-sm text-slate-600">
            Give them these details. <strong>This password is shown only once.</strong> They&apos;ll choose their own when they sign in
            {users.find((user) => user.email === handover.email)?.mfaRequired ? ', then set up two-factor sign-in on their phone' : ''}.
          </p>
          <dl className="m-0 grid gap-2 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-[160px_1fr]">
            <dt className="font-semibold text-slate-500">Sign in at</dt>
            <dd className="m-0 font-medium text-omni-ink">{typeof window !== 'undefined' ? `${window.location.origin}/admin/login` : '/admin/login'}</dd>
            <dt className="font-semibold text-slate-500">Email</dt>
            <dd className="m-0 font-medium text-omni-ink">{handover.email}</dd>
            <dt className="font-semibold text-slate-500">Temporary password</dt>
            <dd className="m-0 font-mono text-base font-semibold tracking-wide text-omni-ink">{handover.password}</dd>
          </dl>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" onClick={copyHandover} className="rounded-md bg-omni-blue px-4 py-2 text-sm font-semibold text-white">
              {copied ? 'Copied ✓' : 'Copy details'}
            </button>
            <button
              type="button"
              onClick={() => {
                setHandover(null)
                setCopied(false)
              }}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
            >
              Done
            </button>
          </div>
        </section>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="m-0 text-lg font-semibold text-omni-ink">People with access</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Person</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Two-factor</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => {
                  const self = user.id === admin?.id
                  return (
                    <tr key={user.id} className="border-t border-slate-100 align-top">
                      <td className="px-5 py-4">
                        <span className="block font-semibold text-omni-ink">
                          {user.name || '—'} {self && <span className="font-normal text-slate-400">(you)</span>}
                        </span>
                        <span className="block text-slate-500">{user.email}</span>
                      </td>
                      <td className="px-5 py-4">
                        <Badge tone={user.role === 'super_admin' ? 'blue' : 'slate'}>{roleName(user.role)}</Badge>
                      </td>
                      <td className="px-5 py-4">{statusOf(user)}</td>
                      <td className="px-5 py-4">{mfaOf(user)}</td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap justify-end gap-x-3 gap-y-1 text-sm font-semibold">
                          <button type="button" onClick={() => edit(user)} className="text-omni-blue">Edit</button>
                          {!self && <button type="button" onClick={() => newTemporaryPassword(user)} className="text-omni-blue">New temporary password</button>}
                          {!self && user.mfaEnabled && (
                            <button type="button" onClick={() => resetTwoFactor(user)} className="text-omni-blue">Reset two-factor</button>
                          )}
                          {!self && <button type="button" onClick={() => remove(user)} className="text-red-600">Remove</button>}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>

        <form onSubmit={handleSubmit} className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="m-0 text-lg font-semibold text-omni-ink">{isEditing ? 'Edit person' : 'Add a person'}</h2>
          <p className="mt-1 mb-5 text-sm text-slate-600">
            {isEditing ? 'Change their details or role.' : 'They get a temporary password to sign in with, and choose their own straight away.'}
          </p>

          <div className="grid gap-4">
            <label className="grid gap-2 text-sm font-semibold text-slate-700">
              Name
              <input value={form.name} onChange={(event) => update('name', event.target.value)} required className="min-h-11 rounded-md border border-slate-300 px-3 font-normal outline-none focus:border-omni-blue" />
            </label>
            <label className="grid gap-2 text-sm font-semibold text-slate-700">
              Work email
              <input type="email" value={form.email} onChange={(event) => update('email', event.target.value)} required className="min-h-11 rounded-md border border-slate-300 px-3 font-normal outline-none focus:border-omni-blue" />
            </label>
            <fieldset className="m-0 grid gap-2 border-0 p-0">
              <legend className="mb-2 p-0 text-sm font-semibold text-slate-700">Role</legend>
              {ROLES.map((role) => (
                <label
                  key={role.value}
                  className={`flex cursor-pointer gap-3 rounded-lg border px-3 py-2.5 text-sm ${form.role === role.value ? 'border-omni-blue bg-omni-blue/5' : 'border-slate-200'} ${
                    isEditing && form.id === admin?.id ? 'pointer-events-none opacity-60' : ''
                  }`}
                >
                  <input type="radio" name="role" value={role.value} checked={form.role === role.value} onChange={() => update('role', role.value)} className="mt-1 accent-omni-blue" />
                  <span>
                    <span className="block font-semibold text-omni-ink">{role.label}</span>
                    <span className="block text-slate-500">{role.hint}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            <label className="flex cursor-pointer items-start gap-3 rounded-lg bg-slate-50 px-3 py-3 text-sm">
              <input type="checkbox" checked={form.mfaRequired} onChange={(event) => update('mfaRequired', event.target.checked)} className="mt-1 size-4 accent-omni-blue" />
              <span>
                <span className="block font-semibold text-omni-ink">Require two-factor sign-in</span>
                <span className="block text-slate-500">A code from an app on their phone at every sign-in. Recommended.</span>
              </span>
            </label>
          </div>

          <div className="mt-6 flex gap-3">
            <button type="submit" disabled={saving} className="rounded-md bg-omni-blue px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
              {saving ? 'Saving…' : isEditing ? 'Save changes' : 'Add person'}
            </button>
            {isEditing && (
              <button type="button" onClick={() => setForm(emptyForm)} className="rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700">
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>
    </CmsShell>
  )
}
