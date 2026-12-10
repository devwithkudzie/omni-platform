'use client'

import Link from 'next/link'
import { Fragment } from 'react'
import AssessmentModalButton from '@/components/assessment/AssessmentModalButton'
import { LandingIcon } from '@/features/landing/icons'

// Text comes from features/home/data/homeContent.js (editable in the CMS).
export default function HomeHero({ content }) {
  return (
    <section className="hx-hero">
      <div className="hx-hero__visual" aria-hidden="true">
        <img src={content.image} alt="" />
        <span className="hx-hero__arc" />
        <span className="hx-hero__stroke" />
      </div>

      <div className="site-container hx-hero__grid">
        <div className="hx-hero__copy">
          <p className="hx-eyebrow hx-eyebrow--pipe">{content.eyebrow}</p>
          <h1>
            {content.titleLines.map((line, index) => (
              <Fragment key={index}>
                {index > 0 ? ' ' : null}
                <span className={`hx-hero__line${index === content.titleLines.length - 1 ? ' hx-hero__accent' : ''}`}>{line}</span>
              </Fragment>
            ))}
          </h1>
          <p className="hx-hero__lede">{content.lede}</p>
          <div className="hx-hero__actions">
            <AssessmentModalButton className="hx-btn hx-btn--primary" step="meeting">
              {content.primaryButton} <span aria-hidden="true">→</span>
            </AssessmentModalButton>
            <Link className="hx-btn hx-btn--outline" href="#solutions">
              {content.secondaryButton}
            </Link>
          </div>
        </div>

        <div className="hx-hero__bottom">
          <ul className="hx-hero__benefits" aria-label="Built for scale. Designed for people.">
            {content.benefits.map((item, index) => (
              <li key={index}>
                <span className="hx-ring">
                  <LandingIcon name={item.icon} tone="plain" />
                </span>
                <span>
                  <strong>{item.title}</strong>
                  {item.text}
                </span>
              </li>
            ))}
          </ul>

          <aside className="hx-hero__card">
            <LandingIcon name="chart" tone="plain" />
            <p>{content.card}</p>
          </aside>
        </div>
      </div>
    </section>
  )
}
