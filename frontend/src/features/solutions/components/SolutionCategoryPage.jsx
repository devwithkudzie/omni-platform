import LandingPage from '@/features/landing/LandingPage'
import { solutionCategoryConfig } from '@/features/landing/pageConfigs'

export default function SolutionCategoryPage({ page, slug, breadcrumbs, cardLabel = 'Service' }) {
  const config = solutionCategoryConfig(page, { breadcrumbs, cardLabel })
  return <LandingPage config={config} copyId={slug ? `/solutions/${slug}` : undefined} />
}
