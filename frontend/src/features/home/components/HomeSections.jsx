'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import AssessmentModalButton from '@/components/assessment/AssessmentModalButton'
import { LandingIcon } from '@/features/landing/icons'
import LatestInsights from './LatestInsights'

const AUTOPLAY_MS = 7000
// The "Shaping the Conversation" insights section is hidden until articles are
// published; set to true to show it again.
const SHOW_INSIGHTS = false

function Check() {
  return (
    <span className="hx-check" aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <path d="m7.5 12.3 3 3 6-6.3" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  )
}

function TrustedBy({ content }) {
  return (
    <section className="hx-logos" aria-label="Trusted by leading organisations">
      <div className="site-container">
        <p className="hx-eyebrow">{content.eyebrow}</p>
        <ul>
          {content.images.map((image, index) => (
            <li key={index}>
              <img src={image} alt={`Partner ${index + 1}`} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function SolutionsSection({ content }) {
  return (
    <section className="hx-section hx-section--soft" id="solutions">
      <div className="site-container">
        <div className="hx-head hx-head--split">
          <div>
            <p className="hx-eyebrow">{content.eyebrow}</p>
            <h2>{content.heading}</h2>
            <p>{content.intro}</p>
          </div>
          <Link className="hx-link" href="/solutions/customer-experience-solutions">
            {content.link} <span aria-hidden="true">→</span>
          </Link>
        </div>

        <div className="hx-solution-grid">
          {content.items.map((item) => (
            <article className="hx-solution" key={item.href}>
              <div className="hx-solution__media">
                <img src={item.image} alt="" />
              </div>
              <div className="hx-solution__body">
                <span className="hx-solution__badge">
                  <LandingIcon name={item.icon} tone="plain" />
                </span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
                <Link className="hx-link" href={item.href}>
                  {item.link} <span aria-hidden="true">→</span>
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

function WhySection({ content }) {
  return (
    <section className="hx-why">
      <div className="hx-why__media" aria-hidden="true">
        <span className="hx-why__arc" />
        <span className="hx-why__tick" />
        <img src={content.image} alt="" />
      </div>

      <div className="site-container hx-why__inner">
        <div className="hx-why__copy">
          <p className="hx-eyebrow">{content.eyebrow}</p>
          <h2>{content.heading}</h2>
          <p className="hx-why__lede">{content.intro}</p>
          <ul>
            {content.points.map((point, index) => (
              <li key={index}>
                <span className="hx-ring hx-ring--soft">
                  <LandingIcon name={point.icon} tone="plain" />
                </span>
                <span>
                  <strong>{point.title}</strong>
                  {point.text}
                </span>
              </li>
            ))}
          </ul>
          <Link className="hx-btn hx-btn--primary hx-why__cta" href="/about/who-we-are">
            {content.button} <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  )
}

function ImpactSection({ content }) {
  return (
    <section className="hx-impact">
      <div className="site-container">
        <div className="hx-head hx-head--center">
          <p className="hx-eyebrow">{content.eyebrow}</p>
          <h2>{content.heading}</h2>
          <p className="hx-head__copy">{content.intro}</p>
          <p className="hx-head__tag">{content.tagline}</p>
        </div>
        <dl className="hx-impact__grid">
          {content.stats.map((stat, index) => (
            <div key={index}>
              <LandingIcon name={stat.icon} tone="plain" />
              <span>
                <dt>{stat.value}</dt>
                <dd>{stat.label}</dd>
              </span>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

function TestimonialsSection({ content }) {
  const testimonials = content.items
  const [index, setIndex] = useState(0)
  const active = testimonials[index] || testimonials[0]
  const dots = Math.min(testimonials.length, 3)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    const timer = setInterval(() => setIndex((current) => (current + 1) % testimonials.length), AUTOPLAY_MS)
    return () => clearInterval(timer)
  }, [testimonials.length])

  function step(direction) {
    setIndex((current) => (current + direction + testimonials.length) % testimonials.length)
  }

  return (
    <section className="hx-quotes">
      <div className="site-container">
        <div className="hx-head hx-head--center">
          <p className="hx-eyebrow">{content.eyebrow}</p>
          <h2>{content.heading}</h2>
          <p className="hx-head__copy">{content.intro}</p>
        </div>

        <div className="hx-quotes__stage">
          <button type="button" className="hx-quotes__nav" onClick={() => step(-1)} aria-label="Previous testimonial">
            <span aria-hidden="true">‹</span>
          </button>
          <figure className="hx-quotes__card">
            <span className="hx-quotes__mark" aria-hidden="true">“</span>
            <blockquote>{active.quote}</blockquote>
            <figcaption>
              <strong>{active.title}</strong>
              <span>{active.company}</span>
            </figcaption>
          </figure>
          <button type="button" className="hx-quotes__nav" onClick={() => step(1)} aria-label="Next testimonial">
            <span aria-hidden="true">›</span>
          </button>
        </div>

        <div className="hx-quotes__dots">
          {Array.from({ length: dots }, (_, dot) => (
            <span className={index % dots === dot ? 'is-active' : ''} key={dot} />
          ))}
        </div>
      </div>
    </section>
  )
}

function DashboardLaptop() {
  const bars = [34, 52, 40, 66, 48, 74, 58, 82, 62, 90, 70, 96]
  return (
    <svg className="hx-laptop" viewBox="0 0 520 340" aria-hidden="true">
      <rect x="58" y="12" width="404" height="270" rx="14" fill="#1b1f2e" />
      <rect x="70" y="24" width="380" height="246" rx="4" fill="#f5f8fe" />
      <rect x="70" y="24" width="64" height="246" fill="#e9eefa" />
      {[0, 1, 2, 3, 4, 5].map((row) => (
        <rect key={row} x="82" y={48 + row * 26} width={row === 1 ? 40 : 34} height="6" rx="3" fill={row === 1 ? '#2443c7' : '#c9d3e8'} />
      ))}
      <rect x="146" y="36" width="96" height="40" rx="6" fill="#fff" />
      <rect x="252" y="36" width="96" height="40" rx="6" fill="#fff" />
      <rect x="358" y="36" width="80" height="40" rx="6" fill="#fff" />
      <rect x="156" y="58" width="52" height="9" rx="3" fill="#14206b" />
      <rect x="262" y="58" width="44" height="9" rx="3" fill="#2443c7" />
      <rect x="368" y="58" width="40" height="9" rx="3" fill="#e82830" />
      <rect x="146" y="86" width="202" height="86" rx="6" fill="#fff" />
      <path d="M156 152 C 180 140, 196 146, 214 128 S 252 112, 270 120 S 306 100, 338 96" fill="none" stroke="#2443c7" strokeWidth="2.5" />
      <rect x="358" y="86" width="80" height="86" rx="6" fill="#fff" />
      <circle cx="398" cy="129" r="26" fill="none" stroke="#e6ebf5" strokeWidth="12" />
      <circle cx="398" cy="129" r="26" fill="none" stroke="#2443c7" strokeWidth="12" strokeDasharray="90 200" transform="rotate(-90 398 129)" />
      <circle cx="398" cy="129" r="26" fill="none" stroke="#e82830" strokeWidth="12" strokeDasharray="34 200" strokeDashoffset="-90" transform="rotate(-90 398 129)" />
      <rect x="146" y="182" width="292" height="78" rx="6" fill="#fff" />
      {bars.map((height, bar) => (
        <rect key={bar} x={160 + bar * 23} y={252 - height * 0.6} width="12" height={height * 0.6} rx="2" fill={bar % 3 === 2 ? '#8ea6ec' : '#2443c7'} />
      ))}
      <path d="M20 282 H500 L486 304 Q482 310 472 310 H48 Q38 310 34 304 Z" fill="#c9ced9" />
      <rect x="226" y="282" width="68" height="8" rx="4" fill="#aeb4c2" />
    </svg>
  )
}

function AssessmentSection({ content }) {
  return (
    <section className="hx-assess">
      <div className="site-container">
        <div className="hx-assess__panel">
          <div className="hx-assess__copy">
            <p className="hx-eyebrow">{content.eyebrow}</p>
            <h2>{content.heading}</h2>
            <p>{content.intro}</p>
            <AssessmentModalButton
              className="hx-btn hx-btn--primary"
              context={{ category: 'Yamurai OmniContact', title: 'CX Health Check', objective: 'Assess CX readiness and next steps', type: 'cx_health_check' }}
            >
              {content.button} <span aria-hidden="true">→</span>
            </AssessmentModalButton>
          </div>

          <div className="hx-assess__media">
            <DashboardLaptop />
          </div>

          <aside className="hx-assess__card">
            <h3>{content.listHeading}</h3>
            <ul>
              {content.items.map((item, index) => (
                <li key={index}>
                  <Check />
                  {item}
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </div>
    </section>
  )
}

function FinalCta({ content }) {
  return (
    <section className="hx-final">
      <div className="site-container hx-final__inner">
        <div>
          <p className="hx-eyebrow">{content.eyebrow}</p>
          <h2>{content.heading}</h2>
          <p>{content.body}</p>
        </div>
        <div className="hx-final__actions">
          <AssessmentModalButton className="hx-btn hx-btn--primary" step="meeting">
            {content.primaryButton} <span aria-hidden="true">→</span>
          </AssessmentModalButton>
          <AssessmentModalButton className="hx-btn hx-btn--outline">{content.secondaryButton}</AssessmentModalButton>
          <p className="hx-final__micro">{content.note}</p>
        </div>
      </div>
    </section>
  )
}

// Text comes from features/home/data/homeContent.js (editable in the CMS).
export default function HomeSections({ content }) {
  return (
    <>
      <TrustedBy content={content.logos} />
      <SolutionsSection content={content.solutions} />
      <WhySection content={content.why} />
      <ImpactSection content={content.impact} />
      <TestimonialsSection content={content.testimonials} />
      <AssessmentSection content={content.healthCheck} />
      {SHOW_INSIGHTS && <LatestInsights content={content.insights} />}
      <FinalCta content={content.final} />
    </>
  )
}
