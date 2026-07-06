import { useEffect, useState } from 'react'
import { portfolio } from '../../data/portfolio'
import useClock from '../../hooks/useClock'
import { INTERACTION_MODES, useExperienceStore } from '../../state/useExperienceStore'

const PHONE_CONTACT_WIDTH = 390
const PHONE_CONTACT_HEIGHT = 844
const PHONE_SCREEN_INSET = 2

const CONTACT_ALERTS = {
  contacts: {
    title: 'Contacts Access Denied',
    message: 'You\'re already viewing the best candidate',
    action: 'I Know',
  },
  edit: {
    title: 'Editing Access Denied',
    message: 'You are not the owner of this contact data',
    action: 'OK',
  },
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

const formatLockscreenTime = (date) =>
  date
    .toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true })
    .replace(/\s?[AP]M$/i, '')

const formatLockscreenDate = (date) => {
  const day = date.toLocaleDateString([], { day: 'numeric' })
  const weekday = date.toLocaleDateString([], { weekday: 'short' })

  return `${day} ${weekday}`
}

function createPhoneClipPath(frame) {
  const { width, height } = frame
  const corners =
    frame.corners?.length === 4
      ? frame.corners
      : [
          { x: 0, y: 0 },
          { x: width, y: 0 },
          { x: width, y: height },
          { x: 0, y: height },
        ]
  const centerX = width / 2
  const centerY = height / 2

  const points = corners.map((corner) => {
    const dx = centerX - corner.x
    const dy = centerY - corner.y
    const distance = Math.hypot(dx, dy) || 1
    const x = corner.x + (dx / distance) * PHONE_SCREEN_INSET
    const y = corner.y + (dy / distance) * PHONE_SCREEN_INSET

    return `${clamp(x, 0, width).toFixed(2)}px ${clamp(y, 0, height).toFixed(2)}px`
  })

  return `polygon(${points.join(', ')})`
}

function PhoneGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M6.7 3.6 4.9 5.4c-.5.5-.7 1.2-.4 1.9 1.5 4.8 5.4 8.7 10.2 10.2.7.2 1.4.1 1.9-.4l1.8-1.8c.5-.5.5-1.3 0-1.8l-2.3-2.3c-.4-.4-1.1-.5-1.6-.2l-1.2.7c-.4.2-.9.2-1.3-.1a10 10 0 0 1-3.6-3.6c-.3-.4-.3-.9-.1-1.3L9 5.5c.3-.5.2-1.2-.2-1.6L6.5 1.6"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.2"
      />
    </svg>
  )
}

function MailGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M4 6.5h16v11H4z"
        fill="none"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="2"
      />
      <path
        d="m4.8 7.2 7.2 5.7 7.2-5.7"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
    </svg>
  )
}

function GitHubGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M12 2.5a9.7 9.7 0 0 0-3.1 18.9c.5.1.7-.2.7-.5v-1.8c-2.8.6-3.4-1.2-3.4-1.2-.4-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.6 1.1 1.6 1.1.9 1.5 2.3 1.1 2.9.8.1-.7.4-1.1.7-1.4-2.2-.2-4.6-1.1-4.6-4.9 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.7 1a9.5 9.5 0 0 1 4.8 0c1.9-1.3 2.7-1 2.7-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.8-2.3 4.7-4.6 4.9.4.3.7 1 .7 1.9v2.6c0 .3.2.6.7.5A9.7 9.7 0 0 0 12 2.5Z"
        clipRule="evenodd"
      />
    </svg>
  )
}

function PhoneStatusBar({ time }) {
  return (
    <>
      <span className="phone-status-time">{time}</span>
      <span className="phone-status-icons" aria-hidden="true">
        <span className="phone-cellular-icon">
          <i />
          <i />
          <i />
          <i />
        </span>
        <svg className="phone-wifi-icon" viewBox="0 0 19 14" focusable="false">
          <path d="M1.8 4.8c4.4-3.5 11-3.5 15.4 0" />
          <path d="M5.2 8.1c2.5-1.9 6.1-1.9 8.6 0" />
          <circle cx="9.5" cy="11.2" r="1.45" />
        </svg>
        <span className="phone-battery-icon" />
      </span>
    </>
  )
}

function ContactAction({ label, href, disabled = false, children }) {
  const className = `phone-contact-action ${disabled || !href ? 'is-disabled' : ''}`
  const content = (
    <>
      <span className="phone-contact-action-icon">{children}</span>
      <span>{label}</span>
    </>
  )

  if (href && !disabled) {
    const external = href.startsWith('http')

    return (
      <a
        className={className}
        href={href}
        target={external ? '_blank' : undefined}
        rel={external ? 'noreferrer' : undefined}
      >
        {content}
      </a>
    )
  }

  return (
    <button type="button" className={className} disabled>
      {content}
    </button>
  )
}

function ContactRow({ icon, label, value, href }) {
  return (
    <div className="phone-contact-row">
      <span className="phone-contact-row-icon">{icon}</span>
      <span className="phone-contact-row-label">{label}</span>
      {href ? (
        <a className="phone-contact-row-value" href={href}>
          {value}
        </a>
      ) : (
        <span className="phone-contact-row-value">{value}</span>
      )}
    </div>
  )
}

export default function PhoneOverlay() {
  const interactionMode = useExperienceStore((state) => state.interactionMode)
  const phoneScreenFrame = useExperienceStore((state) => state.phoneScreenFrame)
  const phoneFocusSettled = useExperienceStore((state) => state.phoneFocusSettled)
  const visible =
    interactionMode === INTERACTION_MODES.PHONE ||
    interactionMode === INTERACTION_MODES.PHONE_CLOSING ||
    interactionMode === INTERACTION_MODES.PHONE_RETURN
  const isClosing = interactionMode === INTERACTION_MODES.PHONE_CLOSING
  const isReturning = interactionMode === INTERACTION_MODES.PHONE_RETURN
  const overlayReady = phoneFocusSettled || isClosing || isReturning
  const [lockscreenRevealed, setLockscreenRevealed] = useState(false)
  const [bioExpanded, setBioExpanded] = useState(false)
  const [contactAlert, setContactAlert] = useState(null)
  const bioPageOpen = bioExpanded && !isClosing && !isReturning
  const now = useClock(visible && overlayReady)

  useEffect(() => {
    if (!phoneFocusSettled || isClosing || isReturning) {
      return undefined
    }

    const timeout = window.setTimeout(() => setLockscreenRevealed(true), 80)
    return () => window.clearTimeout(timeout)
  }, [isClosing, isReturning, phoneFocusSettled])

  if (!visible || !overlayReady || !phoneScreenFrame) return null

  const width = Math.max(0, phoneScreenFrame.width)
  const height = Math.max(0, phoneScreenFrame.height)
  const scale = Math.max(
    width / PHONE_CONTACT_WIDTH,
    height / PHONE_CONTACT_HEIGHT,
  )
  const contactWidth = PHONE_CONTACT_WIDTH * scale
  const contactHeight = PHONE_CONTACT_HEIGHT * scale
  const contactLeft = (width - contactWidth) / 2
  const contactTop = (height - contactHeight) / 2
  const clipPath = createPhoneClipPath({ ...phoneScreenFrame, width, height })
  const phoneNumber = portfolio.links.phone ?? '(000) 000-0000'
  const emailAddress = portfolio.links.email ?? 'name@example.com'
  const phoneHref = portfolio.links.phone
    ? `tel:${portfolio.links.phone.replace(/[^\d+]/g, '')}`
    : null
  const emailHref = portfolio.links.email ? `mailto:${portfolio.links.email}` : null
  const lockscreenTime = formatLockscreenTime(now)
  const lockscreenDate = formatLockscreenDate(now)

  return (
    <div
      className={`phone-screen-overlay ${isClosing ? 'is-closing' : ''} ${isReturning ? 'is-returning' : ''}`}
      aria-label="Phone contact screen"
    >
      <div
        className="phone-screen-stage"
        style={{
          width,
          height,
          transform: `translate3d(${phoneScreenFrame.left}px, ${phoneScreenFrame.top}px, 0)`,
          clipPath,
          WebkitClipPath: clipPath,
        }}
        onClick={(event) => event.stopPropagation()}
        onPointerDown={(event) => event.stopPropagation()}
      >
        <section
          className="phone-contact-screen"
          style={{
            width: PHONE_CONTACT_WIDTH,
            height: PHONE_CONTACT_HEIGHT,
            transform: `translate3d(${contactLeft}px, ${contactTop}px, 0) scale(${scale})`,
          }}
        >
          <header className="phone-contact-status">
            <PhoneStatusBar time={lockscreenTime} />
          </header>

          <div
            className={`phone-contact-page ${bioPageOpen ? 'is-covered' : ''}`}
            aria-hidden={bioPageOpen}
          >
            <nav className="phone-contact-nav" aria-label="Contact navigation">
              <button
                type="button"
                className="phone-contact-back"
                aria-label="Contacts"
                onClick={() => setContactAlert(CONTACT_ALERTS.contacts)}
              >
                <span aria-hidden="true" />
                Contacts
              </button>
              <button
                type="button"
                className="phone-contact-edit"
                onClick={() => setContactAlert(CONTACT_ALERTS.edit)}
              >
                Edit
              </button>
            </nav>

            <div className="phone-contact-scroll">
              <div className="phone-contact-hero">
                <div className="phone-contact-avatar">
                  {portfolio.profileImage ? (
                    <img src={portfolio.profileImage} alt={`${portfolio.name} portrait`} />
                  ) : (
                    <span>Profile<br />Photo</span>
                  )}
                </div>
                <h1>{portfolio.name}</h1>
              </div>

              <div className="phone-contact-actions">
                <ContactAction label="call" href={phoneHref} disabled={!phoneHref}>
                  <PhoneGlyph />
                </ContactAction>
                <ContactAction label="email" href={emailHref} disabled={!emailHref}>
                  <MailGlyph />
                </ContactAction>
                <ContactAction label="linkedin" href={portfolio.links.linkedin}>
                  <span className="phone-contact-linkedin" aria-hidden="true">in</span>
                </ContactAction>
                <ContactAction label="github" href={portfolio.links.github}>
                  <GitHubGlyph />
                </ContactAction>
              </div>

              <section className="phone-contact-card" aria-label="Contact details">
                <ContactRow
                  icon={<PhoneGlyph />}
                  label="Phone"
                  value={phoneNumber}
                  href={phoneHref}
                />
                <ContactRow
                  icon={<MailGlyph />}
                  label="Email"
                  value={emailAddress}
                  href={emailHref}
                />
              </section>

              <section className="phone-contact-about">
                <div className="phone-contact-about-heading">
                  <h2>About Me:</h2>
                  <button
                    type="button"
                    className="phone-contact-read-more"
                    onClick={() => setBioExpanded(true)}
                  >
                    Read More &gt;
                  </button>
                </div>
                <p>{portfolio.bio || 'Add a short bio'}</p>
              </section>
            </div>
          </div>

          <section
            className={`phone-bio-page ${bioPageOpen ? 'is-open' : ''}`}
            aria-label="About Cole"
            aria-hidden={!bioPageOpen}
          >
            <nav className="phone-bio-nav" aria-label="Biography navigation">
              <button
                type="button"
                className="phone-bio-back"
                onClick={() => setBioExpanded(false)}
              >
                <span aria-hidden="true">‹</span>
                Cole
              </button>
            </nav>
            <article className="phone-bio-scroll">
              <h2>About Me</h2>
              {(portfolio.extendedBio ?? []).map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </article>
          </section>

          {contactAlert && (
            <div className="phone-contact-alert-layer">
              <section
                className="phone-contact-alert"
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="phone-contact-alert-title"
                aria-describedby="phone-contact-alert-message"
              >
                <div className="phone-contact-alert-copy">
                  <h2 id="phone-contact-alert-title">{contactAlert.title}</h2>
                  <p id="phone-contact-alert-message">{contactAlert.message}</p>
                </div>
                <button type="button" onClick={() => setContactAlert(null)}>
                  {contactAlert.action}
                </button>
              </section>
            </div>
          )}

          <div className="phone-contact-home-indicator" aria-hidden="true" />
        </section>

        <section
          className={`phone-lockscreen-panel ${lockscreenRevealed && !isReturning ? 'is-revealed' : ''}`}
          aria-hidden="true"
          style={{
            width: PHONE_CONTACT_WIDTH,
            height: PHONE_CONTACT_HEIGHT,
            transform: `translate3d(${contactLeft}px, ${contactTop}px, 0) scale(${scale})`,
          }}
        >
          <div className="phone-lockscreen-status">
            <PhoneStatusBar time={lockscreenTime} />
          </div>
          <div className="phone-lockscreen-time">
            <span>{lockscreenDate}</span>
            <strong>{lockscreenTime}</strong>
          </div>
          <div className="phone-lockscreen-home-indicator" />
        </section>
      </div>
    </div>
  )
}
