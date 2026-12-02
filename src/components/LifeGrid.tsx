import { useRef } from 'react';
import { gsap, useGSAP } from '../lib/smoothScroll';
import { srcSetFor } from '../lib/srcset';
import life1 from '../assets/life-1.jpg';
import life2 from '../assets/life-2.jpg';
import life3 from '../assets/life-3.jpg';
import life4 from '../assets/life-4.jpg';
import terrace from '../assets/v2/student-1-main.jpg';
import lounge from '../assets/v2/student-2-main.jpg';
import studio from '../assets/v2/student-3-main.jpg';
import gym from '../assets/wellness-1.jpg';
import './LifeGrid.css';

/** The four photos of the Life @ EPIISOD intro (they fly to the grid and turn into its photos). */
export const LIFE_PHOTOS: Record<number, { src: string; alt: string }> = {
  1: { src: life1, alt: 'The residents’ study lounge' },
  2: { src: life2, alt: 'A resident reading' },
  3: { src: life3, alt: 'A resident studying by the window' },
  4: { src: life4, alt: 'Coffee at the café' },
};

/** The grid's own photos, by the number of the intro photo that flies to each slot and turns into it. */
export const GRID_PHOTOS: Record<number, { src: string; alt: string }> = {
  1: { src: studio, alt: 'A furnished studio with a bed, desk and kitchenette' },
  2: { src: lounge, alt: 'The residents’ lounge' },
  3: { src: terrace, alt: 'The courtyard terrace' },
  4: { src: gym, alt: 'The residents’ gym' },
};

type Tile = { card: { title: string; body: string[] } } | { photo: 1 | 2 | 3 | 4 };

const WELLNESS: Tile = {
  card: {
    title: 'Wellness',
    body: [
      'A fully equipped gym, yoga and pilates classes, and quiet corners to recharge between lectures. Look after your mind and body without leaving home.',
    ],
  },
};
const COMFORT: Tile = {
  card: {
    title: 'Comfort-led design',
    body: [
      'Every studio is furnished for real student life: a queen-size bed, a proper study desk, generous storage and your own kitchenette.',
      'Soft materials, warm light and smart layouts make even the smallest room feel like home.',
    ],
  },
};
const EFFORTLESS: Tile = {
  card: {
    title: 'Effortless living',
    body: [
      'Bills, high-speed Wi-Fi and contents insurance are all included in one weekly price.',
      'Our on-site team, 24/7 security and the resident app take care of the rest, from parcel collection to maintenance requests.',
    ],
  },
};

/** Three columns, cards and photos alternating across the row. The photo numbers are the intro photo that flies to each. */
const COLUMNS: Tile[][] = [
  [WELLNESS, { photo: 3 }],
  [{ photo: 1 }, COMFORT, { photo: 4 }],
  [EFFORTLESS, { photo: 2 }],
];

/**
 * Student life: the heading, then three columns of cards and photos like a bento grid.
 * Phones stack the columns.
 *
 * With `morph` (larger screens, LifeSection) the photos are not shown until the flying
 * copies from the intro land on them, and the cards rise in with the flight (--morph);
 * without it each tile simply rises in as it reaches the screen.
 */
export default function LifeGrid({ morph = false }: { morph?: boolean }) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
        const targets = morph ? '.life-grid__head' : '.life-grid__tile, .life-grid__head';
        gsap.utils.toArray<HTMLElement>(targets).forEach((el) => {
          gsap.from(el, {
            y: 40,
            opacity: 0,
            duration: 0.9,
            ease: 'power3.out',
            scrollTrigger: { trigger: el, start: 'top 90%', once: true },
          });
        });
      });
    },
    { scope: ref, dependencies: [morph], revertOnUpdate: true },
  );

  return (
    <section
      ref={ref}
      className={`life-grid${morph ? ' life-grid--morph' : ''}`}
      aria-label="Student life"
    >
      <div className="life-grid__head heading-group">
        <p className="eyebrow">Student life</p>
        <h2 className="display-title">
          More than just a <em className="medium">room</em>
        </h2>
        <p className="life-grid__lead">
          Life here goes beyond a room: spaces, services and a community that help you settle in, stay well and make the most of every semester.
        </p>
      </div>

      <div className="life-grid__cols">
        {COLUMNS.map((tiles, i) => (
          <div key={i} className="life-grid__col">
            {tiles.map((t) =>
              'card' in t ? (
                <article key={t.card.title} className="life-grid__tile life-grid__card">
                  <h3 className="life-grid__title">{t.card.title}</h3>
                  {t.card.body.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                </article>
              ) : (
                <div key={t.photo} className="life-grid__tile life-grid__photo" data-flight={t.photo}>
                  <img
                    loading="lazy"
                    decoding="async"
                    src={GRID_PHOTOS[t.photo].src}
                    srcSet={srcSetFor(GRID_PHOTOS[t.photo].src)}
                    sizes="(max-width: 700px) 100vw, 33vw"
                    alt={GRID_PHOTOS[t.photo].alt}
                    draggable={false}
                  />
                </div>
              ),
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
