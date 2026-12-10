import LandingPage from '@/features/landing/LandingPage'
import { solutionChildConfig } from '@/features/landing/pageConfigs'

export default function SolutionChildPage({
  page,
  breadcrumbs,
  related,
  relatedEyebrow,
  relatedHeading,
  relatedLabel,
}) {
  const config = solutionChildConfig(page, { breadcrumbs, related, relatedEyebrow, relatedHeading, relatedLabel })

  return <LandingPage config={config} copyId={page.href} />
}
