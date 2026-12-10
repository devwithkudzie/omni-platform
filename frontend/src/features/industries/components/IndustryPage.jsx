import LandingPage from '@/features/landing/LandingPage'
import { industryConfig } from '@/features/landing/pageConfigs'

export default function IndustryPage({ page }) {
  return <LandingPage config={industryConfig(page)} copyId={page.href} />
}
