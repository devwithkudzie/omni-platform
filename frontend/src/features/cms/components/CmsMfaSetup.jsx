'use client'

import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

// Two-factor setup: QR code to scan with an authenticator app (Google or
// Microsoft Authenticator, Authy…), the key for typing in by hand, and the
// first 6-digit code to confirm. Used at first sign-in and in Settings.
//   start()        -> { secret, otpauthUrl }
//   confirm(code)  -> resolves when two-factor is on (throws with a message otherwise)
export default function CmsMfaSetup({ start, confirm, onDone, submitLabel = 'Turn on two-factor sign-in' }) {
  const [setup, setSetup] = useState(null)
  const [qr, setQr] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let alive = true
    start()
      .then(async (data) => {
        if (!alive) return
        setSetup(data)
        setQr(await QRCode.toDataURL(data.otpauthUrl, { margin: 1, width: 220 }))
      })
      .catch((err) => alive && setError(err.message || 'Could not start two-factor setup.'))
    return () => {
      alive = false
    }
    // start() is set up once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const result = await confirm(code.replace(/\s+/g, ''))
      onDone?.(result)
    } catch (err) {
      setError(err.message || 'That code did not work.')
      setCode('')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid gap-4">
      <ol className="m-0 grid list-decimal gap-1 pl-5 text-sm leading-6 text-slate-600">
        <li>Install an authenticator app on your phone, e.g. Google Authenticator or Microsoft Authenticator.</li>
        <li>In the app, add an account and scan this QR code.</li>
        <li>Type the 6-digit code the app shows.</li>
      </ol>

      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
        {qr ? (
          <img src={qr} alt="QR code for your authenticator app" width="176" height="176" className="rounded-lg bg-white p-2" />
        ) : (
          <div className="grid size-44 place-items-center rounded-lg bg-white text-xs font-semibold text-slate-400">
            {error ? 'Not available' : 'Loading…'}
          </div>
        )}
        {setup && (
          <div className="min-w-0 flex-1 text-sm">
            <p className="m-0 font-semibold text-slate-700">Can&apos;t scan?</p>
            <p className="m-0 mt-1 text-slate-600">Choose &ldquo;Enter a setup key&rdquo; in the app and type:</p>
            <code className="mt-2 block break-all rounded-lg bg-white px-3 py-2 font-mono text-[13px] font-semibold tracking-wide text-omni-ink">
              {setup.secret}
            </code>
          </div>
        )}
      </div>

      {error && <p className="m-0 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{error}</p>}

      <form className="grid gap-3" onSubmit={handleSubmit}>
        <label className="grid gap-2 text-sm font-semibold text-slate-700">
          6-digit code
          <input
            value={code}
            onChange={(event) => setCode(event.target.value)}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9 ]{6,7}"
            maxLength={7}
            required
            placeholder="123 456"
            className="rounded-lg border border-slate-300 px-3 py-2.5 text-lg tracking-[0.3em] outline-none focus:border-omni-blue"
          />
        </label>
        <button
          type="submit"
          disabled={busy || !setup}
          className="rounded-lg bg-omni-blue px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {busy ? 'Checking…' : submitLabel}
        </button>
      </form>
    </div>
  )
}
