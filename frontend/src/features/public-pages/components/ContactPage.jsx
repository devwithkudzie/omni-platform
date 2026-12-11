'use client'

import CopyEditOverlay from '@/features/copy/CopyEditOverlay'
import { useCopyEditState, useSiteCopy } from '@/features/copy/useSiteCopy'
import { CONTACT_COPY_ID, contactCopy, publicPages } from '../data/pages'
import PublicPage from './PublicPage'

// The contact page with copy edited in the CMS (Website › Contact Us) applied,
// and click-to-edit when shown inside the CMS editor.
export default function ContactPage() {
  const { config, fields } = useSiteCopy(CONTACT_COPY_ID, contactCopy)
  const editState = useCopyEditState()

  return (
    <>
      <PublicPage page={{ ...config, form: publicPages.contact.form }} />
      {fields && <CopyEditOverlay fields={fields} mode={editState?.mode} selected={editState?.selected} />}
    </>
  )
}
