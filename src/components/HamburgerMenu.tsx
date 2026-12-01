import { useEffect, useId, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, ReactNode, Ref } from 'react';
import { PROPERTIES, REGIONS } from './locationData';
import { setScrollLocked } from '../lib/smoothScroll';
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
    { label: 'Experience · Macquarie Park', href: '/locations/macquarie-park/experience' },
    { label: 'Promotions', href: '/promotions' },
  ],
  contact: [
    { label: 'Contact Us', href: '/contact' },
    { label: 'Join Waitlist', href: '/join-the-waitlist' },
    { label: 'FAQs', href: '/faqs' },
  ],
  blog: [
    { label: 'For Parents', href: '/blog/for-parents' },
    { label: 'For International Students', href: '/blog/for-international-students' },
  ],
};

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

/** A row's big label and the line saying what is behind it. */
function Row({ label, hint }: { label: string; hint: string }) {
  return (
    <span className="menu-panel__text">
      <span className="menu-panel__label">{label}</span>
      <span className="menu-panel__hint">{hint}</span>
    </span>
  );
}

function Group({ label, hint, links, onNavigate, index }: { label: string; hint: string; links: Link[]; onNavigate: () => void; index: number }) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  return (
    <li className={`menu-panel__group${expanded ? ' is-expanded' : ''}`} style={at(index)}>
      <button type="button" className="menu-panel__item" aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded((e) => !e)}>
        <Row label={label} hint={hint} />
        <img className="menu-panel__caret" src={caretDown} width={16} height={16} alt="" />
      </button>
      <div id={id} className="menu-panel__sub">
        <ul className="menu-panel__sub-clip">
          {links.map((l) => (
            <li key={l.label}>
              <a href={l.href} className="menu-panel__sub-link" tabIndex={expanded ? undefined : -1} onClick={onNavigate}>
                {l.label}
                <img src={caretRight} width={14} height={14} alt="" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </li>
  );
}

/**
 * The menu on phones and tablets: a full-screen page. The main list has large rows (Life @ EPIISOD,
 * Contact and Blog expand in place) and Find a room and Book a tour stay pinned at the foot.
 * Locations slides in as a second full-screen page, with a photo card for each open property.
 */
export default function HamburgerMenu({ open, onClose }: HamburgerMenuProps) {
  const [locationsOpen, setLocationsOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const locationsButtonRef = useRef<HTMLButtonElement>(null);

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
    if (!open) setLocationsOpen(false);
  }, [open]);

  const showLocations = (show: boolean) => {
    setLocationsOpen(show);
    requestAnimationFrame(() => (show ? backRef.current : locationsButtonRef.current)?.focus({ preventScroll: true }));
  };

  // Keep Tab within the panel while it's open
  const trapFocus = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab') return;
    const scope = locationsOpen ? panelRef.current?.querySelector('.menu-panel--locations') : panelRef.current?.querySelector('.menu-panel--main');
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
    <div className={`menu-panel menu-panel--${key}`} data-lenis-prevent>
      {children}
    </div>
  );

  return (
    <div className={`hamburger${open ? ' is-open' : ''}`} aria-hidden={!open}>
      <div
        ref={panelRef}
        className={`hamburger__panels${locationsOpen ? ' is-locations' : ''}`}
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
                  <Group index={0} label="Life @ EPIISOD" hint="Why us, the experience, promotions" links={GROUPS.life} onNavigate={onClose} />
                  {/* Every open property, with its photo */}
                  <li style={at(1)}>
                    <button
                      ref={locationsButtonRef}
                      type="button"
                      className="menu-panel__item"
                      aria-label="Locations menu"
                      onClick={() => showLocations(true)}
                    >
                      <Row label="Locations" hint="Find your EPIISOD" />
                      <img className="menu-panel__caret menu-panel__caret--right" src={caretRight} width={16} height={16} alt="" />
                    </button>
                  </li>
                  <Group index={2} label="Contact" hint="Get in touch, join the waitlist, FAQs" links={GROUPS.contact} onNavigate={onClose} />
                  <li style={at(3)}>
                    <a href="/about" className="menu-panel__item" onClick={onClose}>
                      <Row label="About" hint="Our story" />
                      <img className="menu-panel__caret menu-panel__caret--right" src={caretRight} width={16} height={16} alt="" />
                    </a>
                  </li>
                  <Group index={4} label="Blog" hint="For parents and international students" links={GROUPS.blog} onNavigate={onClose} />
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
              <a href="#" className="menu-panel__cta" onClick={onClose}>
                Book a tour
              </a>
            </div>
          </>,
        )}

        {panel(
          'locations',
          <>
            <PanelHeader onClose={onClose} />
            <div className="menu-panel__scroll">
              <button ref={backRef} type="button" className="menu-panel__back" onClick={() => showLocations(false)}>
                <img src={caretLeft} width={16} height={16} alt="" />
                Back
              </button>
              <h2 className="menu-panel__heading">Locations</h2>
              <div className="menu-panel__countries">
                {REGIONS.map((region) => {
                  // Only properties that are open and have a page, as in the desktop menu
                  const here = PROPERTIES.filter((p) => !p.comingSoon && p.href && region.cities.includes(p.city));
                  if (!here.length) return null;
                  return (
                    <section key={region.id} className="menu-panel__country">
                      <p className="menu-panel__country-name">{region.name}</p>
                      <ul className="menu-panel__cards">
                        {here.map((p) => (
                          <li key={p.id} className="menu-panel__card">
                            <a href={p.href} className="menu-panel__card-link" onClick={onClose}>
                              <img className="menu-panel__card-photo" src={p.listingImage ?? p.image} alt="" loading="lazy" decoding="async" />
                              <span className="menu-panel__card-text">
                                <span className="menu-panel__card-city">{p.city}</span>
                                <span className="menu-panel__card-name">{p.name.replace(/^EPIISOD\s+/, '')}</span>
                                <span className="menu-panel__card-cta">
                                  View property
                                  <img src={caretRight} width={14} height={14} alt="" />
                                </span>
                              </span>
                            </a>
                            {p.experienceHref && (
                              <a href={p.experienceHref} className="menu-panel__experience" onClick={onClose}>
                                Experience
                              </a>
                            )}
                          </li>
                        ))}
                      </ul>
                    </section>
                  );
                })}
              </div>
            </div>
          </>,
        )}
      </div>
    </div>
  );
}
