'use client'

import { useState } from 'react'

// Password input with Show/Hide and, for new passwords, the rules the server
// checks (AdminSecurity::passwordProblem): 10+ characters, letters and numbers.
export const PASSWORD_RULES = [
  { label: 'At least 10 characters', test: (value) => value.length >= 10 },
  { label: 'Letters and numbers', test: (value) => /[A-Za-z]/.test(value) && /[0-9]/.test(value) },
]

export default function CmsPasswordField({ label, value, onChange, autoComplete, showRules = false }) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="grid gap-2">
      <label className="grid gap-2 text-sm font-semibold text-slate-700">
        {label}
        <span className="flex overflow-hidden rounded-md border border-slate-300 bg-white focus-within:border-omni-blue focus-within:ring-2 focus-within:ring-omni-blue/20">
          <input
            type={visible ? 'text' : 'password'}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            required
            autoComplete={autoComplete}
            className="min-h-12 min-w-0 flex-1 px-3 font-normal outline-none"
          />
          <button type="button" onClick={() => setVisible((shown) => !shown)} className="px-3 text-sm font-semibold text-omni-blue">
            {visible ? 'Hide' : 'Show'}
          </button>
        </span>
      </label>
      {showRules && (
        <ul className="m-0 flex flex-wrap gap-x-4 gap-y-1 p-0 text-xs font-medium">
          {PASSWORD_RULES.map((rule) => {
            const met = rule.test(value)
            return (
              <li key={rule.label} className={`list-none ${met ? 'text-emerald-700' : 'text-slate-500'}`}>
                {met ? '✓' : '○'} {rule.label}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
