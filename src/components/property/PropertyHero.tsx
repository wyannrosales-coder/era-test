import { lazy, Suspense, useMemo, useRef, useState } from 'react';
import VLine from '../VLine';
import { gsap, useGSAP } from '../../lib/smoothScroll';
import heroLine from '../../assets/hero-line.svg';
import arrowRight from '../../assets/arrow-right-white.svg';
import play from '../../assets/property/icon-play-white.svg';
import tour360 from '../../assets/property/icon-360.svg';
import photosIcon from '../../assets/property/icon-photos.svg';
import type { PropertyContent } from './propertyContent';
import './PropertyHero.css';
import { HIGH_PRIORITY } from '../../lib/img';
import { srcSetFor } from '../../lib/srcset';

// The viewers load only when opened
const Lightbox = lazy(() => import('../ui/Lightbox'));
const TourModal = lazy(() => import('../ui/TourModal'));

type PropertyHeroProps = {
  content: PropertyContent;
  onSeeRooms: () => void;
};

/**
 * Property hero (Figma 539:13191): name over the photo, rooms CTA and media links.
 * Same exit parallax as the homepage hero: as it scrolls away the photo drifts at half
 * speed (so the next section slides over it), the copy lags and fades, and it darkens.
 */
export default function PropertyHero({ content, onSeeRooms }: PropertyHeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [viewer, setViewer] = useState<'photos' | 'tour' | null>(null);
  // Every photo of the property: the hero, the amenities, then each room's
  const photos = useMemo(
    () => [...new Set([content.hero, ...content.amenities.map((a) => a.image), ...content.roomDetails.flatMap((r) => r.photos)])].filter(Boolean),
    [content],
  );
  const tour = content.roomDetails.find((r) => r.virtualTour)?.virtualTour;
  const name = `${content.brand} ${content.place}`;

  useGSAP(
    () => {
      // Larger screens only: on phones the photo stays still, which scrolls smoother and saves battery
      gsap.matchMedia().add('(prefers-reduced-motion: no-preference) and (min-width: 701px)', () => {
        gsap
          .timeline({
            defaults: { ease: 'none', duration: 1 },
            scrollTrigger: { trigger: sectionRef.current, start: 'top top', end: 'bottom top', scrub: true },
          })
          .to('.property-hero__image', { yPercent: 50 }, 0)
          .to('.property-hero__content', { y: 320 }, 0)
          .to('.property-hero__content', { opacity: 0, duration: 0.7 }, 0)
          .to('.property-hero__shade', { opacity: 0.6 }, 0);
      });
    },
    { scope: sectionRef },
  );

  return (
    <section ref={sectionRef} className="property-hero">
      <img
        {...HIGH_PRIORITY}
        className="property-hero__image"
        src={content.hero}
        srcSet={srcSetFor(content.hero)}
        sizes="100vw"
        style={content.heroPosition ? { objectPosition: content.heroPosition } : undefined}
        alt=""
      />
      <div className="property-hero__overlay" aria-hidden />
      <div className="property-hero__shade" aria-hidden />

      <div className="property-hero__content">
        <h1 className="type-h1 property-hero__title">
          {content.brand} <em>{content.place}</em>
        </h1>
        {content.streetAddress && <p className="property-hero__address">{content.streetAddress}</p>}

        <VLine src={heroLine} length={50} />

        <div className="property-hero__actions">
          <div className="property-hero__ctas">
            <button type="button" className="property-hero__cta" onClick={onSeeRooms}>
              <span>See all rooms</span>
              <img src={arrowRight} width={24} height={24} alt="" />
            </button>
            {content.experienceHref && (
              <a href={content.experienceHref} className="property-hero__cta property-hero__cta--experience">
                <img src={play} width={24} height={24} alt="" />
                <span>Enter the experience</span>
              </a>
            )}
          </div>

          {/* Only what the property has: its virtual tour and its photos (a property video comes back once there is one) */}
          <div className="property-hero__media">
            {tour && (
              <a
                href={tour}
                className="property-hero__media-link"
                onClick={(e) => {
                  e.preventDefault();
                  setViewer('tour');
                }}
              >
                <span className="property-hero__icon-360">
                  <img src={tour360} width={28.86} height={19.651} alt="" />
                </span>
                <span>360 virtual tour</span>
              </a>
            )}
            {photos.length > 1 && (
              <button type="button" className="property-hero__media-link" onClick={() => setViewer('photos')}>
                <img src={photosIcon} width={24} height={24} alt="" />
                <span>See all photos</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <Suspense fallback={null}>
        {viewer === 'photos' && <Lightbox photos={photos} start={0} name={name} onClose={() => setViewer(null)} />}
        {viewer === 'tour' && tour && <TourModal url={tour} title={name} onClose={() => setViewer(null)} />}
      </Suspense>
    </section>
  );
}
