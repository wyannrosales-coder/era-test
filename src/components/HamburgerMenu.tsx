import { useEffect, useId, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, ReactNode, Ref } from 'react';
import { PROPERTIES, REGIONS } from './locationData';
import type { Region } from './locationData';
import { setScrollLocked } from '../lib/smoothScroll';
import { tourLink } from '../lib/tour';
import logo from '../assets/nav-logo-compact.svg';
import closeIcon from '../assets/menu/close.svg';
import caretRight from '../assets/menu/caret-right.svg';
import caretDown from '../assets/menu/caret-down.svg';
import caretLeft from '../assets/menu/caret-left.svg';
import SettingsButton from './SettingsModal';
import { LanguageRow } from './LanguageSelect';
import './HamburgerMenu.css';

type Link = { label: string; href: string };

/** Expandable groups. Pages not built yet link to '#'. */
const GROUPS: Record<'life' | 'contact' | 'blog', Link[]> = {
  /** The desktop bar's Life @ EPIISOD menu (Figma 539:20915) */
  life: [
    { label: 'Why EPIISOD', href: '/why-epiisod' },
    { label: 'Experience', href: '/experience' },
    { label: 'Promotions', href: '/promotions' },
  ],
  contact: [
    { label: 'Contact us', href: '/contact' },
    { label: 'Join the waitlist', href: '/join-the-waitlist' },
    { label: 'FAQs', href: '/faqs' },
  ],
  blog: [
    { label: 'For Parents', href: '/blog/for-parents' },
    { label: 'For International Students', href: '/blog/for-international-students' },
  ],
};

/** The pages that open over the main list. */
type PageKey = 'life' | 'locations' | 'contact' | 'blog';

type HamburgerMenuProps = {
  open: boolean;
  onClose: () => void;
};

/** `--i` is a row's place in the list, so the rows can arrive one after another. */
const at = (i: number) => ({ '--i': i }) as CSSProperties;

function PanelHeader({ onClose, closeRef }: { onClose: () => void; closeRef?: Ref<HTMLButtonElement> }) {
  return (
    <div className="menu-panel__header">
      <a href="/" className="menu-panel__logo" aria-label="EPIISOD home">
        <img src={logo} width={40} height={40} alt="" />
      </a>
      <button ref={closeRef} type="button" className="menu-panel__close" aria-label="Close menu" onClick={onClose}>
        <img src={closeIcon} width={24} height={24} alt="" />
      </button>
    </div>
  );
}

function BackButton({ onBack }: { onBack: () => void }) {
  return (
    <button type="button" className="menu-panel__back" onClick={onBack}>
      <img src={caretLeft} width={16} height={16} alt="" />
      Back
    </button>
  );
}

/** A row's big label and the line saying what is behind it. */
function Row({ label, hint }: { label: string; hint: string }) {
  return (
    <span className="menu-panel__text">
      <span className="menu-panel__label">{label}</span>
      <span className="menu-panel__hint">{hint}</span>
    </span>
  );
}

/** A country in the Locations page: opens to its cities, each with its open properties. */
function Country({ region, startOpen, onNavigate }: { region: Region; startOpen: boolean; onNavigate: () => void }) {
  const [expanded, setExpanded] = useState(startOpen);
  const id = useId();
  // Only properties that are open and have a page, as in the desktop menu
  const cities = region.cities
    .map((city) => ({ city, places: PROPERTIES.filter((p) => !p.comingSoon && p.href && p.city === city) }))
    .filter((c) => c.places.length);
  const count = cities.reduce((n, c) => n + c.places.length, 0);
  if (!count) return null;
  return (
    <section className={`menu-panel__country${expanded ? ' is-expanded' : ''}`}>
      <button type="button" className="menu-panel__country-head" aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded((e) => !e)}>
        <span className="menu-panel__country-title">{region.name}</span>
        <span className="menu-panel__country-count">
          {count} {count === 1 ? 'property' : 'properties'}
        </span>
        <img className="menu-panel__country-caret" src={caretDown} width={16} height={16} alt="" />
      </button>
      <div id={id} className="menu-panel__country-body">
        <div className="menu-panel__country-clip">
          {cities.map(({ city, places }) => (
            <div key={city} className="menu-panel__city">
              <p className="menu-panel__city-name">{city}</p>
              <ul className="menu-panel__places">
                {places.map((p) => (
                  <li key={p.id} className="menu-panel__place">
                    <img className="menu-panel__place-photo" src={p.listingImage ?? p.image} alt="" loading="lazy" decoding="async" />
                    {/* The whole row is this link (see the CSS) */}
                    <a href={p.href} className="menu-panel__place-link" tabIndex={expanded ? undefined : -1} onClick={onNavigate}>
                      <span className="menu-panel__place-name">{p.name.replace(/^EPIISOD\s+/, '')}</span>
                      <span className="menu-panel__place-cta">View property</span>
                    </a>
                    <img className="menu-panel__place-arrow" src={caretRight} width={16} height={16} alt="" />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * The menu on phones and tablets: a full-screen page. The main list has large rows, and Find a room
 * and Book a tour stay pinned at the foot. Every row that holds more opens its own full-screen page
 * (Life @ EPIISOD, Locations, Contact, Blog), so the menu works one way throughout: tap in, Back out.
 */
export default function HamburgerMenu({ open, onClose }: HamburgerMenuProps) {
  // The page shown on top of the main list, if any
  const [view, setView] = useState<PageKey | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  // While open: freeze the page, start focus on the close button, close on Escape
  useEffect(() => {
    if (!open) return;
    setScrollLocked(true);
    // The chat pill steps aside, so it can't sit over Book a tour
    document.documentElement.classList.add('menu-open');
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => {
      setScrollLocked(false);
      document.documentElement.classList.remove('menu-open');
      document.removeEventListener('keydown', onKey);
      previous?.focus({ preventScroll: true });
    };
  }, [open, onClose]);

  // Each opening starts on the main list
  useEffect(() => {
    if (!open) setView(null);
  }, [open]);

  // Going into a page puts focus on its Back button; coming out returns it to the row that opened it
  const show = (next: PageKey | null, from?: HTMLElement) => {
    if (next) openerRef.current = from ?? null;
    setView(next);
    requestAnimationFrame(() => {
      if (next) panelRef.current?.querySelector<HTMLElement>(`.menu-panel--${next} .menu-panel__back`)?.focus({ preventScroll: true });
      else openerRef.current?.focus({ preventScroll: true });
    });
  };

  // Keep Tab within the panel while it's open
  const trapFocus = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab') return;
    const scope = panelRef.current?.querySelector(`.menu-panel--${view ?? 'main'}`);
    const focusable = scope ? [...scope.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')].filter((el) => el.tabIndex !== -1) : [];
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const panel = (key: string, children: ReactNode) => (
    <div className={`menu-panel menu-panel--${key}${key === 'main' ? '' : ' menu-panel--page'}${view === key ? ' is-active' : ''}`} data-lenis-prevent>
      {children}
    </div>
  );

  // Properties that have an experience page
  const experiences = PROPERTIES.filter((p) => !p.comingSoon && p.experienceHref);

  /** A page of links: a big title and one large row per link. */
  const linkPage = (key: Exclude<PageKey, 'locations'>, title: string) =>
    panel(
      key,
      <>
        <PanelHeader onClose={onClose} />
        <div className="menu-panel__scroll">
          <BackButton onBack={() => show(null)} />
          <h2 className="menu-panel__heading">{title}</h2>
          <ul className="menu-panel__links">
            {GROUPS[key].map((l) => (
              <li key={l.label}>
                <a href={l.href} className="menu-panel__link" onClick={onClose}>
                  {l.label}
                  <img src={caretRight} width={16} height={16} alt="" />
                </a>
                {/* Each property's own experience page, as tags under Experience */}
                {key === 'life' && l.label === 'Experience' && experiences.length > 0 && (
                  <ul className="menu-panel__tags" aria-label="Enter a property's experience">
                    {experiences.map((p) => (
                      <li key={p.id}>
                        <a href={p.experienceHref} className="menu-panel__tag" onClick={onClose}>
                          {p.name.replace(/^EPIISOD\s+/, '')}
                          <img src={caretRight} width={12} height={12} alt="" />
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </div>
      </>,
    );

  /** A main-list row that opens a page. */
  const pageRow = (key: PageKey, label: string, hint: string, index: number) => (
    <li style={at(index)}>
      <button type="button" className="menu-panel__item" aria-label={`${label} menu`} onClick={(e) => show(key, e.currentTarget)}>
        <Row label={label} hint={hint} />
        <img className="menu-panel__caret" src={caretRight} width={16} height={16} alt="" />
      </button>
    </li>
  );

  return (
    <div className={`hamburger${open ? ' is-open' : ''}`} aria-hidden={!open}>
      <div
        ref={panelRef}
        className={`hamburger__panels${view ? ' has-page' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        onKeyDown={trapFocus}
      >
        {panel(
          'main',
          <>
            <PanelHeader onClose={onClose} closeRef={closeRef} />
            <div className="menu-panel__scroll">
              <nav aria-label="Menu">
                <ul className="menu-panel__items">
                  {pageRow('life', 'Life @ EPIISOD', 'Why us, the experience, promotions', 0)}
                  {pageRow('locations', 'Locations', 'Find your EPIISOD', 1)}
                  {pageRow('contact', 'Contact us', 'Get in touch, join the waitlist, FAQs', 2)}
                  <li style={at(3)}>
                    <a href="/about" className="menu-panel__item" onClick={onClose}>
                      <Row label="About us" hint="Our story" />
                      <img className="menu-panel__caret" src={caretRight} width={16} height={16} alt="" />
                    </a>
                  </li>
                  {pageRow('blog', 'Blog', 'For parents and international students', 4)}
                </ul>
              </nav>
              <div className="menu-panel__extras" style={at(5)}>
                <LanguageRow className="menu-panel__languages" />
                <SettingsButton row />
              </div>
            </div>
            <div className="menu-panel__actions">
              <a href="/find-a-room" className="menu-panel__cta menu-panel__cta--ghost" onClick={onClose}>
                Find a room
              </a>
              <a {...tourLink(undefined, onClose)} className="menu-panel__cta">
                Book a tour
              </a>
            </div>
          </>,
        )}

        {linkPage('life', 'Life @ EPIISOD')}

        {panel(
          'locations',
          <>
            <PanelHeader onClose={onClose} />
            <div className="menu-panel__scroll">
              <BackButton onBack={() => show(null)} />
              <h2 className="menu-panel__heading">Locations</h2>
              {/* One section per country, each opening to its cities and their properties */}
              <div className="menu-panel__countries">
                {REGIONS.map((region, i) => (
                  <Country key={region.id} region={region} startOpen={i === 0} onNavigate={onClose} />
                ))}
              </div>
            </div>
          </>,
        )}

        {linkPage('contact', 'Contact us')}
        {linkPage('blog', 'Blog')}
      </div>
    </div>
  );
}
