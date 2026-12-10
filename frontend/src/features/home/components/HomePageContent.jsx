'use client'

import CopyEditOverlay from '@/features/copy/CopyEditOverlay'
import { useCopyEditState, useSiteCopy } from '@/features/copy/useSiteCopy'
import { HOME_COPY_ID, homeContent } from '../data/homeContent'
import HomeHero from './HomeHero'
import HomeSections from './HomeSections'

// The home page with copy edited in the CMS (Website › Home) applied, and
// click-to-edit when shown inside the CMS editor.
export default function HomePageContent() {
  const { config: content, fields } = useSiteCopy(HOME_COPY_ID, homeContent)
  const editState = useCopyEditState()

  return (
    <>
      <HomeHero content={content.hero} />
      <HomeSections content={content} />
      {fields && <CopyEditOverlay fields={fields} mode={editState?.mode} selected={editState?.selected} />}
    </>
  )
}
