import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PROPERTIES } from './locationData';
import { experienceHref } from '../lib/links';
import './ExperienceGate.css';

type ExperienceGateProps = {
  /** Runs when a link is followed, so the menu around it can close. */
  onNavigate: () => void;
  /** Where the trigger sits: the desktop menu's page column or the phone menu's Life page. */
  placement?: 'menu' | 'phone';
};

/**
 * The way into the experience pages from a menu. They are brochure-style showpieces, not part of the
 * main flow, so the menu only carries a quiet word, "Experience", and a tap opens a small card
 * first: one deliberate step (Enter) before leaving for the page. A stray tap just shows the card.
 */
export default function ExperienceGate({ onNavigate, placement = 'menu' }: ExperienceGateProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const enterRef = useRef<HTMLAnchorElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const places = PROPERTIES.filter((p) => !p.comingSoon && experienceHref(p.id));

  useEffect(() => {
    if (!open) return;
    enterRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        return;
      }
      if (e.key !== 'Tab' || !cardRef.current) return;
      const items = [...cardRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')];
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    // Captured, so Escape closes this card before it closes the menu behind it
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      triggerRef.current?.focus({ preventScroll: true });
    };
  }, [open]);

  const follow = () => {
    setOpen(false);
    onNavigate();
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={`xp-gate__trigger xp-gate__trigger--${placement}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <span>Experience</span>
        <small>Brochure</small>
      </button>
      {open &&
        createPortal(
          <div className="xp-gate" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
            <div ref={cardRef} className="xp-gate__card" role="dialog" aria-modal="true" aria-labelledby={`${id}-title`}>
              <p className="xp-gate__eyebrow">Brochure</p>
              <h2 id={`${id}-title`} className="xp-gate__title">
                The EPIISOD experience
              </h2>
              <p className="xp-gate__text">A brochure-style tour of our spaces, atmosphere and everyday living. It opens as a page of its own.</p>
              <div className="xp-gate__actions">
                <a ref={enterRef} href="/experience" className="xp-gate__enter" onClick={follow}>
                  Enter
                </a>
                <button type="button" className="xp-gate__close" onClick={() => setOpen(false)}>
                  Not now
                </button>
              </div>
              {places.length > 0 && (
                <p className="xp-gate__places">
                  Or go straight to{' '}
                  {places.map((p, i) => (
                    <span key={p.id}>
                      {i > 0 && ', '}
                      <a href={experienceHref(p.id)} onClick={follow}>
                        {p.name.replace(/^EPIISOD\s+/, '')}
                      </a>
                    </span>
                  ))}
                </p>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
