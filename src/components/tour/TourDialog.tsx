import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { createPortal } from 'react-dom';
import type { TourRequest } from '../../lib/tour';
import { setScrollLocked } from '../../lib/smoothScroll';
import { DIAL_CODES, POLICY_LINKS } from '../../lib/siteLinks';
import { PROPERTIES } from '../locationData';
import '../auth/AuthModal.css';
import './TourHost.css';

const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NOT_SURE = 'not-sure';

/** The Book a tour form (opened by TourHost). */
type Errors = Partial<Record<'name' | 'email' | 'phone' | 'agree', string>>;

export default function TourDialog({ req, onClose }: { req: TourRequest; onClose: () => void }) {
  // Tours are of the properties that are open; one that isn't yet is noted, and the form still goes to the team
  const open = PROPERTIES.filter((p) => !p.comingSoon);
  const asked = PROPERTIES.find((p) => p.id === req.propertyId);
  const [property, setProperty] = useState(asked && !asked.comingSoon ? asked.id : open[0]?.id ?? NOT_SURE);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [dial, setDial] = useState(DIAL_CODES[0].country);
  const [phone, setPhone] = useState('');
  const [wechat, setWechat] = useState('');
  const [date, setDate] = useState('');
  const [kind, setKind] = useState<'in-person' | 'video'>('in-person');
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [done, setDone] = useState<string | null>(null);
  const firstRef = useRef<HTMLInputElement>(null);
  const thanksRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    firstRef.current?.focus();
    setScrollLocked(true);
    document.documentElement.classList.add('auth-open');
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.documentElement.classList.remove('auth-open');
      setScrollLocked(false);
      previous?.focus?.({ preventScroll: true });
    };
  }, [onClose]);

  useEffect(() => {
    if (done) thanksRef.current?.focus();
  }, [done]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next: Errors = {};
    if (!name.trim()) next.name = 'Please enter your name';
    if (!EMAIL_OK.test(email.trim())) next.email = 'Please enter a valid email address';
    if (phone.replace(/\D/g, '').length < 6) next.phone = 'Please enter your phone number';
    if (!agree) next.agree = 'Please agree to the Privacy Policy to continue';
    setErrors(next);
    if (Object.keys(next).length) {
      // Take the reader to the first thing to fix
      const first = (e.currentTarget as HTMLFormElement).querySelector<HTMLElement>(`[name="${Object.keys(next)[0]}"]`);
      first?.focus();
      return;
    }
    // TODO: send the request to the CRM. Prototype: nothing is sent.
    setDone(`T-${Math.random().toString(36).slice(2, 7).toUpperCase()}`);
  };

  // A field's message goes as soon as it's edited
  const clear = (k: keyof Errors) => errors[k] && setErrors((e) => ({ ...e, [k]: undefined }));
  const err = (k: keyof Errors) =>
    errors[k] ? (
      <span id={`tour-${k}-error`} className="auth__error">
        {errors[k]}
      </span>
    ) : null;
  const a11y = (k: keyof Errors) => ({ 'aria-invalid': !!errors[k] || undefined, 'aria-describedby': errors[k] ? `tour-${k}-error` : undefined });
  const placeName = PROPERTIES.find((p) => p.id === property)?.name;

  return createPortal(
    <div className="auth" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="auth__dialog tour-form" role="dialog" aria-modal="true" aria-labelledby="tour-title">
        <button type="button" className="auth__close" aria-label="Close" onClick={onClose}>
          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden>
            <path d="M3 3l10 10M13 3L3 13" />
          </svg>
        </button>

        {done ? (
          <div className="tour-form__done" role="status">
            <h2 id="tour-title" ref={thanksRef} tabIndex={-1} className="auth__title">
              Thank you, {name.trim().split(/\s+/)[0]}
            </h2>
            <p className="auth__text">
              We’ve received your tour request{placeName ? ` for ${placeName}` : ''}. Our team will email you within one
              business day to confirm a time{kind === 'video' ? ' and send the video call link' : ''}.
            </p>
            <p className="tour-form__ref">
              Your reference <strong>{done}</strong>
            </p>
            <button type="button" className="auth__submit" onClick={onClose}>
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <h2 id="tour-title" className="auth__title">
              Book a tour
            </h2>
            <p className="auth__text">See your room before you decide. Visit in person, or join a live video tour from home.</p>
            {asked?.comingSoon && (
              <p className="auth__help">
                {asked.name} opens in {asked.openingYear ?? 'the future'}. You can tour one of our open homes now, and we’ll
                keep you updated about {asked.name.replace(/^EPIISOD\s+/, '')}.
              </p>
            )}

            <fieldset className="tour-form__kinds">
              <legend className="auth__label">Tour type</legend>
              {(
                [
                  ['in-person', 'In person'],
                  ['video', 'Live video call'],
                ] as const
              ).map(([v, label]) => (
                <label key={v} className={`tour-form__kind${kind === v ? ' is-on' : ''}`}>
                  <input type="radio" name="kind" value={v} checked={kind === v} onChange={() => setKind(v)} />
                  {label}
                </label>
              ))}
            </fieldset>

            <label className="auth__field">
              <span className="auth__label">Property</span>
              <select className="tour-form__select" name="property" value={property} onChange={(e) => setProperty(e.target.value)}>
                {open.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {p.city}
                  </option>
                ))}
                <option value={NOT_SURE}>Not sure yet</option>
              </select>
            </label>

            <label className={`auth__field${errors.name ? ' has-error' : ''}`}>
              <span className="auth__label">Full name *</span>
              <input ref={firstRef} name="name" autoComplete="name" value={name} onChange={(e) => (setName(e.target.value), clear('name'))} {...a11y('name')} />
              {err('name')}
            </label>

            <label className={`auth__field${errors.email ? ' has-error' : ''}`}>
              <span className="auth__label">Email address *</span>
              <input
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(e) => (setEmail(e.target.value), clear('email'))}
                placeholder="you@example.com"
                {...a11y('email')}
              />
              {err('email')}
            </label>

            <div className={`auth__field${errors.phone ? ' has-error' : ''}`}>
              <label className="auth__label" htmlFor="tour-phone">
                Phone number *
              </label>
              <div className="tour-form__phone">
                <select className="tour-form__select" aria-label="Country calling code" value={dial} onChange={(e) => setDial(e.target.value)}>
                  {DIAL_CODES.map((d) => (
                    <option key={d.country} value={d.country}>
                      {d.country} ({d.code})
                    </option>
                  ))}
                </select>
                <input
                  id="tour-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel-national"
                  value={phone}
                  onChange={(e) => (setPhone(e.target.value), clear('phone'))}
                  {...a11y('phone')}
                />
              </div>
              {err('phone')}
            </div>

            <div className="tour-form__row">
              <label className="auth__field">
                <span className="auth__label">WeChat ID (optional)</span>
                <input name="wechat" autoComplete="off" value={wechat} onChange={(e) => setWechat(e.target.value)} />
              </label>
              <label className="auth__field">
                <span className="auth__label">Preferred date</span>
                <input name="date" type="date" min={new Date().toISOString().slice(0, 10)} value={date} onChange={(e) => setDate(e.target.value)} />
              </label>
            </div>

            <label className={`auth__check auth__check--agree${errors.agree ? ' has-error' : ''}`}>
              <input name="agree" type="checkbox" checked={agree} onChange={(e) => (setAgree(e.target.checked), clear('agree'))} {...a11y('agree')} />
              <span>
                I agree to EPIISOD’s{' '}
                <a href={POLICY_LINKS.privacy} target="_blank" rel="noopener noreferrer">
                  Privacy Policy
                </a>{' '}
                and to being contacted about my tour.
              </span>
            </label>
            {err('agree')}

            <button type="submit" className="auth__submit">
              Request a tour
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M4 12h15M13 6l6 6-6 6" />
              </svg>
            </button>
          </form>
        )}
      </div>
    </div>,
    document.body,
  );
}
