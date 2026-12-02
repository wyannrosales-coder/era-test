import { useEffect, useRef, useState } from 'react';
import LifeIntro from './LifeIntro';
import LifeGrid, { GRID_PHOTOS, LIFE_PHOTOS } from './LifeGrid';
import partnersLeft from '../assets/partners-left.jpg';
import partnersRight from '../assets/partners-right.jpg';
import { gsap, ScrollTrigger, scrollToY, useGSAP } from '../lib/smoothScroll';
import './LifeSection.css';

/** The intro's photos and where each lands. Photos 3 and 2 carry on to Partners' left and right frames. */
const FLYERS = [1, 2, 3, 4] as const;
const CARRY: Record<number, string> = { 3: '.partners__photo--left', 2: '.partners__photo--right' };
/** Each photo sets off a little after the one before it; all land together. */
const LAG = [0, 0.07, 0.13, 0.2];
const LAG_CARRY: Record<number, number> = { 3: 0, 2: 0.12 };

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Smootherstep: eases in and out with no abrupt middle. */
const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
/** The Partners photos the two carried flyers turn into. */
const SIDE_PHOTO: Record<number, string> = { 3: partnersLeft, 2: partnersRight };

/** Whether the photos fly (larger screens, motion allowed); phones and reduced motion keep the plain stacked layout. */
const canMorph = () => !matchMedia('(max-width: 700px)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches;

type Box = { x: number; y: number; w: number; h: number; l: number; t: number; cw: number; ch: number; r: number };
/** A photo frame's place on screen, and where its picture sits inside it (as shares of the frame). */
const radii = new WeakMap<HTMLElement, number>();
function measure(frame: HTMLElement): Box {
  const f = frame.getBoundingClientRect();
  const img = frame.querySelector('img')!.getBoundingClientRect();
  const w = f.width || 1;
  const h = f.height || 1;
  return {
    x: f.left,
    y: f.top,
    w,
    h,
    l: (img.left - f.left) / w,
    t: (img.top - f.top) / h,
    cw: img.width / w,
    ch: img.height / h,
    r: radius(frame),
  };
}
function radius(frame: HTMLElement) {
  let r = radii.get(frame);
  if (r === undefined) {
    r = parseFloat(getComputedStyle(frame).borderTopLeftRadius) || 0;
    radii.set(frame, r);
  }
  return r;
}

/**
 * Life @ EPIISOD: the intro (the heading with four floating photos), then the student life grid, which rises from
 * below and pushes the intro up and away as one long scroll. On larger screens the four photos fly across the gap and
 * turn into the grid's photos (see the fly-through below).
 */
export default function LifeSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const flyersRef = useRef<HTMLDivElement>(null);
  const [morph, setMorph] = useState(canMorph);

  useEffect(() => {
    const mqs = [matchMedia('(max-width: 700px)'), matchMedia('(prefers-reduced-motion: reduce)')];
    const on = () => setMorph(canMorph());
    mqs.forEach((m) => m.addEventListener('change', on));
    return () => mqs.forEach((m) => m.removeEventListener('change', on));
  }, []);

  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!section) return;

      // Parallax (phones and reduced-motion-free screens without the fly-through): each layer of the intro drifts at
      // its own --speed from the moment the intro enters until it has left. Phones use smaller speeds (LifeIntro.css)
      // and a short catch-up, so the drift is gentle and smooth under a finger.
      const intro = section.querySelector<HTMLElement>('.life__intro');
      if (!intro) return;
      gsap.matchMedia().add(
        {
          motion: '(prefers-reduced-motion: no-preference)',
          phone: '(max-width: 700px)',
        },
        (ctx) => {
          const { motion, phone } = ctx.conditions as {
            motion: boolean;
            phone: boolean;
          };
          if (!motion) return;
          // (With the fly-through the photos don't drift: they leave from where they rest)
          const layers = morph ? '[data-parallax]:not(.life-intro__photo)' : '[data-parallax]';
          gsap.utils.toArray<HTMLElement>(layers).forEach((el) => {
            const speed = parseFloat(getComputedStyle(el).getPropertyValue('--speed')) || 0;
            gsap.fromTo(
              el,
              { y: () => speed * window.innerHeight },
              {
                y: () => -speed * intro.offsetHeight,
                ease: 'none',
                scrollTrigger: {
                  trigger: intro,
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: phone ? 0.6 : true,
                  invalidateOnRefresh: true,
                },
              },
            );
          });
        },
      );

      // The push. Each section arrives faster than the page scrolls and the one it replaces lags behind, so the new
      // one visibly overtakes it from below rather than just following it:
      //   intro → grid: the grid rises faster, the intro lingers;
      //   grid → Partners: Partners rises faster, the grid lingers.
      // The triggers are the static slot and section (never the moving layers), so their positions stay true.
      gsap.matchMedia().add(
        { motion: '(prefers-reduced-motion: no-preference)', phone: '(max-width: 700px)' },
        (ctx) => {
          const { motion, phone } = ctx.conditions as { motion: boolean; phone: boolean };
          if (!motion) return;
          const f = phone ? 0.5 : 1; // phones: a gentler lead, and a short catch-up under the finger
          const vh = () => window.innerHeight * f;
          const scrub = phone ? 0.6 : true;
          const slot = section.querySelector<HTMLElement>('.life__slot');
          const content = section.querySelector<HTMLElement>('.life__intro-content');
          const wellness = section.querySelector<HTMLElement>('.life__wellness');
          const grid = section.querySelector<HTMLElement>('.life-grid');
          const partners = document.querySelector<HTMLElement>('.partners');
          const run = (target: HTMLElement | null, from: () => number, to: () => number, trigger: HTMLElement | null, start: string, end: string) => {
            if (!target || !trigger) return;
            gsap.fromTo(
              target,
              { y: from },
              { y: to, ease: 'none', scrollTrigger: { trigger, start, end, scrub, invalidateOnRefresh: true } },
            );
          };
          run(wellness, () => vh() * 0.3, () => 0, slot, 'top bottom', 'top top');
          run(content, () => 0, () => vh() * 0.2, slot, 'top bottom', 'top top');
          run(grid, () => 0, () => vh() * 0.2, section, 'bottom bottom', 'bottom top');
          run(partners, () => vh() * 0.3, () => 0, section, 'bottom bottom', 'bottom top');
        },
      );
    },
    { scope: sectionRef, dependencies: [morph], revertOnUpdate: true },
  );

  /**
   * The fly-through. Four copies of the intro's photos sit on a fixed layer and, as the grid rises from below, each one
   * travels from its place in the intro to its place in the grid (shape, crop and corners included), then the real
   * photo takes over. Two of them then carry on from the grid to the Partners frames. Everything is read from the
   * page's own positions each frame, so it stays true however the page lays out.
   */
  useEffect(() => {
    const section = sectionRef.current;
    const layer = flyersRef.current;
    if (!morph || !section || !layer) return;
    const grid = section.querySelector<HTMLElement>('.life-grid');
    const partners = document.querySelector<HTMLElement>('.partners');
    if (!grid) return;
    const flyers = FLYERS.map((n) => {
      const el = layer.querySelector<HTMLElement>(`[data-n="${n}"]`)!;
      const imgs = el.querySelectorAll('img');
      return {
        n,
        el,
        imgs: [imgs[0], imgs[1], imgs[2]] as (HTMLImageElement | undefined)[], // intro, grid, Partners
        intro: section.querySelector<HTMLElement>(`.life-intro__photo--${n}`)!,
        tile: grid.querySelector<HTMLElement>(`[data-flight="${n}"]`)!,
        side: CARRY[n] ? document.querySelector<HTMLElement>(CARRY[n]) : null,
      };
    });
    if (flyers.some((f) => !f.intro || !f.tile)) return;

    const shown = new Map<HTMLElement, boolean>();
    const show = (el: HTMLElement | null, on: boolean) => {
      if (!el || shown.get(el) === on) return;
      shown.set(el, on);
      el.style.visibility = on ? '' : 'hidden';
    };
    /** Sizes, crops and corners from `a` to `b` at t; the pictures fade into each other as it goes. */
    const place = (f: (typeof flyers)[number], a: Box, b: Box, t: number, fade: [number, number, number]) => {
      f.el.style.transform = `translate3d(${mix(a.x, b.x, t)}px, ${mix(a.y, b.y, t)}px, 0)`;
      f.el.style.width = `${mix(a.w, b.w, t)}px`;
      f.el.style.height = `${mix(a.h, b.h, t)}px`;
      f.el.style.borderRadius = `${mix(a.r, b.r, t)}px`;
      const l = `${mix(a.l, b.l, t) * 100}%`;
      const tp = `${mix(a.t, b.t, t) * 100}%`;
      const w = `${mix(a.cw, b.cw, t) * 100}%`;
      const h = `${mix(a.ch, b.ch, t) * 100}%`;
      f.imgs.forEach((img, i) => {
        if (!img) return;
        img.style.left = l;
        img.style.top = tp;
        img.style.width = w;
        img.style.height = h;
        img.style.opacity = String(fade[i]);
      });
    };
    /** How far into its flight the picture has turned into the next one (the middle of the flight does the turning). */
    const turn = (t: number) => ease(clamp((t - 0.15) / 0.7));

    // The flight follows the scroll through a short glide, so a quick flick still plays as one smooth move
    let c1 = 0;
    let c2 = 0;
    let lastM = -1;
    let ready = false;
    let moving = true;
    const frame = (_time: number, deltaTime: number) => {
      const vh = window.innerHeight;
      // reads first (one layout), then writes
      const raw1 = clamp((vh * 0.92 - grid.getBoundingClientRect().top) / (vh * 0.9)); // intro → grid: as the grid rises into view
      const raw2 = partners ? clamp((vh * 0.9 - partners.getBoundingClientRect().top) / (vh * 0.75)) : 0; // grid → Partners
      const k = 1 - Math.exp(-Math.min(deltaTime, 100) / 1000 / 0.14);
      const settled = Math.abs(raw1 - c1) < 0.0004 && Math.abs(raw2 - c2) < 0.0004;
      if (ready && settled && c1 === raw1 && c2 === raw2) {
        moving = false;
        return;
      }
      moving = true;
      // arriving mid-page (reload, anchor): already in place, nothing to replay
      if (!ready) {
        c1 = raw1;
        c2 = raw2;
        ready = true;
      } else {
        c1 = settled ? raw1 : c1 + (raw1 - c1) * k;
        c2 = settled ? raw2 : c2 + (raw2 - c2) * k;
      }
      const m = Math.round(ease(c1) * 1000) / 1000;
      if (m !== lastM) {
        lastM = m;
        grid.style.setProperty('--morph', String(m));
      }
      const flying = c1 > 0.0005 && c1 < 0.9995;
      const carrying = c2 > 0.0005 && c2 < 0.9995;
      const boxes = flyers.map((f) => {
        const carry = !!f.side;
        if (flying) return [measure(f.intro), measure(f.tile)] as const;
        if (carry && carrying) return [measure(f.tile), measure(f.side!)] as const;
        return null;
      });
      flyers.forEach((f, i) => {
        const carry = !!f.side;
        const on = flying || (carry && carrying);
        f.el.style.display = on ? '' : 'none';
        show(f.intro, c1 <= 0.0005);
        show(f.tile, c1 >= 0.9995 && !(carry && carrying));
        if (f.side) show(f.side, c2 >= 0.9995);
        const bx = boxes[i];
        if (!on || !bx) return;
        if (flying) {
          const t = ease(clamp((c1 - LAG[f.n - 1]) / (1 - LAG[3])));
          place(f, bx[0], bx[1], t, [1, turn(t), 0]);
        } else {
          const t = ease(clamp((c2 - LAG_CARRY[f.n]) / (1 - 0.12)));
          place(f, bx[0], bx[1], t, [0, 1, turn(t)]);
        }
      });
    };

    // Only runs while the page is in range, and until the glide settles
    const st = ScrollTrigger.create({
      trigger: section,
      start: 'top bottom',
      end: () => `bottom top+=${Math.round(window.innerHeight * 0.15)}`,
      invalidateOnRefresh: true,
      onToggle: () => (moving = true), // crossing either end of the range: settle the final state
    });
    const tick: gsap.TickerCallback = (t, d) => {
      if (st.isActive || moving) frame(t, d);
    };
    gsap.ticker.add(tick);
    ScrollTrigger.addEventListener('refresh', refreshFrame);
    function refreshFrame() {
      ready = false;
      moving = true;
    }
    frame(0, 16);
    return () => {
      gsap.ticker.remove(tick);
      ScrollTrigger.removeEventListener('refresh', refreshFrame);
      st.kill();
      flyers.forEach((f) => {
        f.el.style.display = 'none';
        [f.intro, f.tile, f.side].forEach((el) => el && (el.style.visibility = ''));
      });
      grid.style.removeProperty('--morph');
    };
  }, [morph]);

  const skipToGrid = () => {
    const grid = sectionRef.current?.querySelector<HTMLElement>('.life-grid');
    if (grid) scrollToY(grid.getBoundingClientRect().top + window.scrollY);
  };

  return (
    <section ref={sectionRef} className="life" aria-label="Life at EPIISOD">
      <div className="life__intro">
        <div className="life__intro-content">
          <LifeIntro onNext={skipToGrid} />
        </div>
      </div>
      <div className="life__slot">
        <div className="life__wellness">
          <LifeGrid morph={morph} />
        </div>
      </div>
      {morph && (
        <div ref={flyersRef} className="life__flyers" aria-hidden>
          {FLYERS.map((n) => (
            <div key={n} className="life__flyer" data-n={n} style={{ display: 'none' }}>
              <img src={LIFE_PHOTOS[n].src} alt="" draggable={false} />
              <img src={GRID_PHOTOS[n].src} alt="" draggable={false} />
              {SIDE_PHOTO[n] && <img src={SIDE_PHOTO[n]} alt="" draggable={false} />}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
