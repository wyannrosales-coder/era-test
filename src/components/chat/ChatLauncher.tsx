import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { setChatOpen, warmChat } from '../../lib/chat';

const BUBBLE_KEY = 'epiisod-chat-bubble'; // '1': minimised to the bubble (remembered across visits)
const SPOT_KEY = 'epiisod-chat-bubble-spot'; // where the bubble was left: { side, y } (y as a share of the screen)
const HIDDEN_KEY = 'epiisod-enquiry-dismissed'; // dropped on the ×: hidden for this visit
const SIZE = 56;
const EDGE = 16;
const DRAG_FROM = 6; // px of movement before a press counts as a drag rather than a tap

type Spot = { side: 'left' | 'right'; y: number };

const read = <T,>(store: Storage | undefined, key: string, fallback: T): T => {
  try {
    const v = store?.getItem(key);
    return v == null ? fallback : (JSON.parse(v) as T);
  } catch {
    return fallback;
  }
};
const write = (store: Storage | undefined, key: string, value: unknown) => {
  try {
    store?.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode: not remembered */
  }
};
const local = typeof window !== 'undefined' ? window.localStorage : undefined;
const session = typeof window !== 'undefined' ? window.sessionStorage : undefined;

const isPhone = () => window.matchMedia('(max-width: 600px)').matches;
/** The bubble's top-left for a spot, kept clear of the nav at the top and the screen's foot. */
const place = (spot: Spot) => {
  const minY = 84;
  const maxY = window.innerHeight - SIZE - EDGE;
  return {
    x: spot.side === 'left' ? EDGE : window.innerWidth - SIZE - EDGE,
    y: Math.min(maxY, Math.max(minY, spot.y * window.innerHeight)),
  };
};

/**
 * The chat's launcher. On larger screens it starts as the "Chat with us" pill; its × minimises it to a round bubble
 * (as on phones), which is remembered. The bubble can be dragged anywhere, and on release it glides to the nearest side
 * of the screen, like Messenger's chat heads; a tap opens the chat. Dragging it onto the × that appears at the foot of
 * the screen hides it for the visit.
 */
export default function ChatLauncher({ shown, tag, forms }: { shown: boolean; tag?: string; forms: boolean }) {
  const [phone, setPhone] = useState(isPhone);
  const [minimised, setMinimised] = useState(() => read(local, BUBBLE_KEY, false));
  const [hidden, setHidden] = useState(() => read(session, HIDDEN_KEY, false));
  const [spot, setSpot] = useState<Spot | null>(() => read<Spot | null>(local, SPOT_KEY, null));
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const [overBin, setOverBin] = useState(false);
  const press = useRef<{ x0: number; y0: number; dx: number; dy: number; moved: boolean; id: number } | null>(null);
  const binRef = useRef<HTMLDivElement>(null);
  const [, relayout] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 600px)');
    const on = () => setPhone(mq.matches);
    mq.addEventListener('change', on);
    // keep a placed bubble on screen when the window changes size
    const onResize = () => relayout((n) => n + 1);
    window.addEventListener('resize', onResize);
    return () => {
      mq.removeEventListener('change', on);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  if (hidden) return null;
  const bubble = phone || minimised;

  const minimise = () => {
    setMinimised(true);
    write(local, BUBBLE_KEY, true);
  };

  const onDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    const r = e.currentTarget.getBoundingClientRect();
    press.current = { x0: e.clientX, y0: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, moved: false, id: e.pointerId };
  };
  const onMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    if (!p.moved) {
      if (Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < DRAG_FROM) return;
      p.moved = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* not capturable (e.g. a synthetic event): the drag still follows while over the bubble */
      }
    }
    const x = Math.min(window.innerWidth - SIZE, Math.max(0, e.clientX - p.dx));
    const y = Math.min(window.innerHeight - SIZE, Math.max(0, e.clientY - p.dy));
    setDrag({ x, y });
    const bin = binRef.current?.getBoundingClientRect();
    setOverBin(!!bin && Math.hypot(e.clientX - (bin.left + bin.width / 2), e.clientY - (bin.top + bin.height / 2)) < 70);
  };
  const onUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const p = press.current;
    press.current = null;
    if (!p) return;
    if (!p.moved) {
      setChatOpen(true); // a tap
      return;
    }
    if (overBin) {
      setHidden(true);
      write(session, HIDDEN_KEY, true);
    } else if (drag) {
      // glide to the nearer side, at the height it was let go
      const next: Spot = { side: drag.x + SIZE / 2 < window.innerWidth / 2 ? 'left' : 'right', y: drag.y / window.innerHeight };
      setSpot(next);
      write(local, SPOT_KEY, next);
    }
    setDrag(null);
    setOverBin(false);
    try {
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    } catch {
      /* already released */
    }
  };

  const at = drag ?? (spot ? place(spot) : null);
  const style = bubble && at ? { left: at.x, top: at.y, right: 'auto', bottom: 'auto' } : undefined;
  const cls = [
    'enquiry-pill',
    shown ? 'is-shown' : '',
    forms ? 'enquiry-pill--forms' : '',
    bubble ? 'enquiry-pill--bubble' : '',
    at && bubble ? 'is-placed' : '',
    drag ? 'is-dragging' : '',
    overBin ? 'is-over-bin' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const icon = (
    <svg className="enquiry-pill__icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.2">
      <path d="M2 3.2h12v7.6H8.4L5 13.6v-2.8H2z" strokeLinejoin="round" />
    </svg>
  );

  return (
    <>
      <div className={cls} style={style}>
        {bubble ? (
          <button
            type="button"
            className="enquiry-pill__link"
            onPointerEnter={warmChat}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={() => {
              press.current = null;
              setDrag(null);
              setOverBin(false);
            }}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setChatOpen(true))}
            aria-haspopup="dialog"
            aria-label="Chat with us (drag to move)"
          >
            {icon}
          </button>
        ) : (
          <>
            <button type="button" className="enquiry-pill__link" onPointerEnter={warmChat} onClick={() => setChatOpen(true)} aria-haspopup="dialog" aria-label="Chat with us">
              {icon}
              <span>Chat with us</span>
              {tag && <span className="enquiry-pill__tag">{tag}</span>}
            </button>
            <button type="button" className="enquiry-pill__close" aria-label="Minimise chat button" onClick={minimise}>
              <svg viewBox="0 0 10 10" width="8" height="8" aria-hidden="true" stroke="currentColor" strokeWidth="1.3">
                <path d="M1.5 5h7" />
              </svg>
            </button>
          </>
        )}
      </div>
      {/* While the bubble is dragged: drop it here to hide it */}
      <div ref={binRef} className={`chat-bin${drag ? ' is-on' : ''}${overBin ? ' is-hot' : ''}`} aria-hidden="true">
        <svg viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
          <path d="M4 4l8 8M12 4l-8 8" />
        </svg>
      </div>
    </>
  );
}
