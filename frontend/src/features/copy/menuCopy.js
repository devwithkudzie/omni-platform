'use client'

import { navMenu } from '@/components/navigation/navigation.data'
import { MENU_COPY_ID, menuCopyData, menuKey } from './menuCopyData'
import { useSiteCopy } from './useSiteCopy'

// Returns the navbar text with CMS edits (Site Copy › Menu) applied, in
// navMenu's order. Inside the CMS editor's Menu page it also returns the
// editable fields. Used by the desktop navbar and the mobile menu.
export function useNavMenu() {
  const { config, fields } = useSiteCopy(MENU_COPY_ID, menuCopyData)
  return {
    home: config.home.label,
    groups: navMenu.map((group) => config[menuKey(group.label)]),
    button: config.button.label,
    fields,
  }
}
