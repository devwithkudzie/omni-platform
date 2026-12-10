import LandingPage from '@/features/landing/LandingPage'
import { industryIndexConfig } from '@/features/landing/pageConfigs'

export default function IndustryIndexPage({ page }) {
  return <LandingPage config={industryIndexConfig(page)} copyId="/industries" />
}
