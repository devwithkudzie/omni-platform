'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import CmsMfaSetup from './CmsMfaSetup'
import CmsPasswordField from './CmsPasswordField'
import { adminLogin, confirmLoginMfa, setFirstPassword, startLoginMfaSetup, verifyLoginMfa } from '../services/cmsApi'

// Sign-in in steps: password → (temporary password) choose your own →
// (two-factor required) set up the authenticator app, or enter its 6-digit code.
const STEP_TEXT = {
  login: { eyebrow: 'Secure sign in', title: 'Welcome back', intro: 'Sign in to edit the Yamurai OmniContact website.' },
  change_password: {
    eyebrow: 'First sign-in',
    title: 'Choose your password',
    intro: 'You signed in with a temporary password. Choose your own to continue.',
  },
  mfa_setup: {
    eyebrow: 'Two-factor sign-in',
    title: 'Protect your account',
    intro: 'Your account needs a second step at sign-in: a code from an app on your phone. This takes about a minute.',
  },
  mfa: { eyebrow: 'Two-factor sign-in', title: 'Enter your code', intro: 'Open your authenticator app and type the 6-digit code for Yamurai OmniContact CMS.' },
}

export default function CmsLogin() {
  const router = useRouter()
  const [step, setStep] = useState('login')
  const [challenge, setChallenge] = useState('')
  const [who, setWho] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [code, setCode] = useState('')
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function next(data) {
    setError('')
    if (data.stage === 'done' || data.token) {
      router.push('/admin/copy')
      return
    }
    setChallenge(data.challenge)
    if (data.admin) setWho(data.admin)
    setStep(data.stage)
    setCode('')
  }

  function restart(message) {
    setStep('login')
    setChallenge('')
    setPassword('')
    setError(message || '')
  }

  async function run(action) {
    setError('')
    setLoading(true)
    try {
      next(await action())
    } catch (err) {
      if (err.payload?.error?.code === 'SESSION_EXPIRED') restart(err.message)
      else setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  function handleLogin(event) {
    event.preventDefault()
    run(() => adminLogin(email, password, remember))
  }

  function handleNewPassword(event) {
    event.preventDefault()
    if (newPassword !== confirmPassword) {
      setError('The two passwords do not match.')
      return
    }
    run(() => setFirstPassword(challenge, newPassword))
  }

  function handleCode(event) {
    event.preventDefault()
    run(() => verifyLoginMfa(challenge, code.replace(/\s+/g, '')))
  }

  const text = STEP_TEXT[step]
  const inputClass =
    'min-h-12 rounded-md border border-slate-300 px-3 font-normal outline-none focus:border-omni-blue focus:ring-2 focus:ring-omni-blue/20'

  return (
    <main className="grid min-h-screen bg-[#eef3f8] lg:grid-cols-[1.05fr_.95fr]">
      <section className="hidden bg-omni-blue px-10 py-12 text-white lg:grid lg:content-between">
        <div>
          <img src="/logo.png" alt="Yamurai OmniContact" className="h-auto w-[170px]" />
        </div>
        <div className="max-w-xl">
          <p className="mb-4 text-[0.78rem] font-semibold uppercase tracking-[0.18em] text-white/70">Website CMS</p>
          <h1 className="m-0 text-[clamp(1.9rem,2.6vw,2.6rem)] font-semibold leading-[1.18]">Edit the website, page by page.</h1>
          <p className="mt-4 max-w-lg text-[0.98rem] font-normal leading-[1.7] text-white/75">
            Click any text on a page to change it, preview it straight away, and publish when it&apos;s ready.
          </p>
        </div>
        <p className="m-0 border-t border-white/15 pt-3 text-sm text-white/60">Protected with two-factor sign-in.</p>
      </section>

      <section className="grid place-items-center px-4 py-10">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-[0_20px_60px_rgba(23,33,60,.08)]">
          <div className="mb-7 lg:hidden">
            <img src="/logo-dark.png" alt="Yamurai OmniContact" className="h-auto w-[150px]" />
          </div>

          <p className="text-[0.76rem] font-semibold uppercase tracking-[0.16em] text-omni-blue">{text.eyebrow}</p>
          <h1 className="mt-2 text-[1.9rem] font-semibold text-omni-ink">{text.title}</h1>
          <p className="mt-2 text-sm font-normal leading-6 text-slate-600">{text.intro}</p>
          {step !== 'login' && who?.email && <p className="mt-1 text-sm font-semibold text-slate-700">{who.email}</p>}

          {error && <div className="mt-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">{error}</div>}

          {step === 'login' && (
            <form className="mt-6 grid gap-4" onSubmit={handleLogin}>
              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                Email
                <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="username" className={inputClass} />
              </label>
              <CmsPasswordField label="Password" value={password} onChange={setPassword} autoComplete="current-password" />
              <label className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-3 text-sm font-medium text-slate-700">
                <span>Keep me signed in for 30 days</span>
                <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} className="size-4 accent-omni-blue" />
              </label>
              <button type="submit" disabled={loading} className="mt-2 min-h-12 rounded-md bg-omni-blue px-5 font-semibold text-white transition hover:opacity-90 disabled:opacity-70">
                {loading ? 'Signing in…' : 'Sign in'}
              </button>
            </form>
          )}

          {step === 'change_password' && (
            <form className="mt-6 grid gap-4" onSubmit={handleNewPassword}>
              <CmsPasswordField label="New password" value={newPassword} onChange={setNewPassword} autoComplete="new-password" showRules />
              <CmsPasswordField label="Type it again" value={confirmPassword} onChange={setConfirmPassword} autoComplete="new-password" />
              <button type="submit" disabled={loading} className="mt-2 min-h-12 rounded-md bg-omni-blue px-5 font-semibold text-white disabled:opacity-70">
                {loading ? 'Saving…' : 'Save password and continue'}
              </button>
            </form>
          )}

          {step === 'mfa_setup' && (
            <div className="mt-6">
              <CmsMfaSetup
                key={challenge}
                start={() => startLoginMfaSetup(challenge)}
                confirm={(value) => confirmLoginMfa(challenge, value)}
                onDone={next}
                submitLabel="Turn on and sign in"
              />
            </div>
          )}

          {step === 'mfa' && (
            <form className="mt-6 grid gap-4" onSubmit={handleCode}>
              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                6-digit code
                <input
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  autoFocus
                  required
                  maxLength={7}
                  placeholder="123 456"
                  className={`${inputClass} text-lg tracking-[0.3em]`}
                />
              </label>
              <button type="submit" disabled={loading} className="min-h-12 rounded-md bg-omni-blue px-5 font-semibold text-white disabled:opacity-70">
                {loading ? 'Checking…' : 'Sign in'}
              </button>
              <p className="m-0 text-xs leading-5 text-slate-500">Lost your phone? Ask a super admin to reset your two-factor sign-in.</p>
            </form>
          )}

          {step !== 'login' && (
            <button type="button" onClick={() => restart('')} className="mt-5 text-sm font-semibold text-omni-blue">
              ← Use a different account
            </button>
          )}
        </div>
      </section>
    </main>
  )
}
