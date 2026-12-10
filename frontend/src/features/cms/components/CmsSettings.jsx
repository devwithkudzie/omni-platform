'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import CmsShell from './CmsShell'
import CmsPendingAuth from './CmsPendingAuth'
import CmsMfaSetup from './CmsMfaSetup'
import CmsPasswordField from './CmsPasswordField'
import {
  changePassword,
  confirmAccountMfa,
  disableAccountMfa,
  fetchAccount,
  startAccountMfaSetup,
  updateAccount,
} from '../services/cmsApi'

// Administration › Settings: every admin's own name, password and two-factor.
function Card({ title, intro, children }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="m-0 text-lg font-semibold text-omni-ink">{title}</h2>
      {intro && <p className="mt-1 mb-0 text-sm leading-6 text-slate-600">{intro}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}

function Message({ tone, children }) {
  if (!children) return null
  const style = tone === 'error' ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'
  return <p className={`m-0 mb-4 rounded-lg border px-3 py-2 text-sm font-medium ${style}`} role={tone === 'error' ? 'alert' : 'status'}>{children}</p>
}

const ROLE_NAMES = { super_admin: 'Super admin', manager: 'Editor', author: 'Viewer' }

export default function CmsSettings() {
  const router = useRouter()
  const [admin, setAdmin] = useState(null)
  const [name, setName] = useState('')
  const [nameMsg, setNameMsg] = useState({})
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [pwMsg, setPwMsg] = useState({})
  const [mfaMode, setMfaMode] = useState('view')
  const [mfaPassword, setMfaPassword] = useState('')
  const [mfaMsg, setMfaMsg] = useState({})
  const [busy, setBusy] = useState('')

  useEffect(() => {
    fetchAccount()
      .then((account) => {
        setAdmin(account)
        setName(account.name || '')
      })
      .catch((err) => {
        if (err.status === 401) router.push('/admin/login')
      })
  }, [router])

  async function saveName(event) {
    event.preventDefault()
    setBusy('name')
    try {
      const data = await updateAccount({ name })
      setAdmin(data.admin)
      setNameMsg({ ok: 'Saved.' })
    } catch (err) {
      setNameMsg({ error: err.message })
    } finally {
      setBusy('')
    }
  }

  async function savePassword(event) {
    event.preventDefault()
    if (next !== again) {
      setPwMsg({ error: 'The two new passwords do not match.' })
      return
    }
    setBusy('password')
    try {
      await changePassword(current, next)
      setCurrent('')
      setNext('')
      setAgain('')
      setPwMsg({ ok: 'Password changed. You have been signed out on your other devices.' })
    } catch (err) {
      setPwMsg({ error: err.message })
    } finally {
      setBusy('')
    }
  }

  async function turnOffMfa(event) {
    event.preventDefault()
    setBusy('mfa')
    try {
      const data = await disableAccountMfa(mfaPassword)
      setAdmin(data.admin)
      setMfaPassword('')
      setMfaMode('view')
      setMfaMsg({ ok: 'Two-factor sign-in is off.' })
    } catch (err) {
      setMfaMsg({ error: err.message })
    } finally {
      setBusy('')
    }
  }

  if (!admin) return <CmsPendingAuth label="Loading your settings…" />

  return (
    <CmsShell admin={admin} title="Settings">
      <div className="grid max-w-3xl gap-6">
        <Card title="Your details" intro={`${admin.email} · ${ROLE_NAMES[admin.role] || admin.role}`}>
          <Message tone="error">{nameMsg.error}</Message>
          <Message>{nameMsg.ok}</Message>
          <form className="flex flex-wrap items-end gap-3" onSubmit={saveName}>
            <label className="grid min-w-[240px] flex-1 gap-2 text-sm font-semibold text-slate-700">
              Name
              <input
                value={name}
                onChange={(event) => {
                  setName(event.target.value)
                  setNameMsg({})
                }}
                required
                maxLength={120}
                className="min-h-12 rounded-md border border-slate-300 px-3 font-normal outline-none focus:border-omni-blue"
              />
            </label>
            <button type="submit" disabled={busy === 'name'} className="min-h-12 rounded-md bg-omni-blue px-5 text-sm font-semibold text-white disabled:opacity-60">
              {busy === 'name' ? 'Saving…' : 'Save name'}
            </button>
          </form>
          <p className="mt-3 mb-0 text-xs text-slate-500">To change your email address, ask a super admin.</p>
        </Card>

        <Card title="Password" intro="Changing your password signs you out on your other devices.">
          <Message tone="error">{pwMsg.error}</Message>
          <Message>{pwMsg.ok}</Message>
          <form className="grid gap-4" onSubmit={savePassword}>
            <CmsPasswordField label="Current password" value={current} onChange={setCurrent} autoComplete="current-password" />
            <div className="grid gap-4 sm:grid-cols-2">
              <CmsPasswordField label="New password" value={next} onChange={setNext} autoComplete="new-password" showRules />
              <CmsPasswordField label="Type it again" value={again} onChange={setAgain} autoComplete="new-password" />
            </div>
            <div>
              <button type="submit" disabled={busy === 'password'} className="min-h-12 rounded-md bg-omni-blue px-5 text-sm font-semibold text-white disabled:opacity-60">
                {busy === 'password' ? 'Saving…' : 'Change password'}
              </button>
            </div>
          </form>
        </Card>

        <Card
          title="Two-factor sign-in"
          intro="A 6-digit code from an app on your phone, asked for after your password. It keeps your account safe even if your password leaks."
        >
          <Message tone="error">{mfaMsg.error}</Message>
          <Message>{mfaMsg.ok}</Message>

          {mfaMode === 'setup' ? (
            <>
              <CmsMfaSetup
                start={startAccountMfaSetup}
                confirm={confirmAccountMfa}
                onDone={(data) => {
                  setAdmin(data.admin)
                  setMfaMode('view')
                  setMfaMsg({ ok: 'Two-factor sign-in is on. You will be asked for a code next time you sign in.' })
                }}
              />
              <button type="button" onClick={() => setMfaMode('view')} className="mt-3 text-sm font-semibold text-slate-600">
                Cancel
              </button>
            </>
          ) : admin.mfaEnabled ? (
            <div className="grid gap-4">
              <p className="m-0 inline-flex w-fit items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700">
                ✓ On
                {admin.mfaRequired ? <span className="font-medium text-emerald-700/80">· required for your account</span> : null}
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setMfaMsg({})
                    setMfaMode('setup')
                  }}
                  className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-omni-ink hover:bg-slate-50"
                >
                  Move to a new phone
                </button>
              </div>
              {!admin.mfaRequired &&
                (mfaMode === 'disable' ? (
                  <form className="flex flex-wrap items-end gap-3" onSubmit={turnOffMfa}>
                    <div className="min-w-[240px] flex-1">
                      <CmsPasswordField label="Your password, to turn it off" value={mfaPassword} onChange={setMfaPassword} autoComplete="current-password" />
                    </div>
                    <button type="submit" disabled={busy === 'mfa'} className="min-h-12 rounded-md bg-red-600 px-5 text-sm font-semibold text-white disabled:opacity-60">
                      Turn off
                    </button>
                  </form>
                ) : (
                  <button type="button" onClick={() => setMfaMode('disable')} className="w-fit text-sm font-semibold text-red-600">
                    Turn off two-factor sign-in
                  </button>
                ))}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMfaMsg({})
                setMfaMode('setup')
              }}
              className="min-h-12 rounded-md bg-omni-blue px-5 text-sm font-semibold text-white"
            >
              Set up two-factor sign-in
            </button>
          )}
        </Card>
      </div>
    </CmsShell>
  )
}
