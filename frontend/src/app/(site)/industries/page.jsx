import RedirectHome from '@/features/industries/components/RedirectHome'

// The Industries overview page was removed: the menu lists each industry
// instead. The server sends /industries/ to the home page (.htaccess); this
// covers anywhere that rule does not run.
export const metadata = {
  title: 'OmniContact',
  robots: { index: false },
}

export default function IndustriesPage() {
  return <RedirectHome />
}
