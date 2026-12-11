'use client'

import { useEffect } from 'react'

export default function RedirectHome() {
  useEffect(() => {
    window.location.replace('/')
  }, [])

  return (
    <>
      <meta httpEquiv="refresh" content="0; url=/" />
      <p style={{ padding: '2rem', textAlign: 'center' }}>
        <a href="/">Continue to the home page</a>
      </p>
    </>
  )
}
