import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { setScrollLocked } from '../../lib/smoothScroll';
import arrowWhite from '../../assets/arrow-right-white.svg';
import closeIcon from '../../assets/menu/close.svg';
import './Lightbox.css';

/** Every photo, full screen: arrows, keyboard or thumbnails to move; Escape to close. */
export default function Lightbox({ photos, start, name, onClose }: { photos: string[]; start: number; name: string; onClose: () => void }) {
  const [index, setIndex] = useState(start);
  const step = useCallback((dir: number) => setIndex((i) => (i + dir + photos.length) % photos.length), [photos.length]);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    setScrollLocked(true);
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      setScrollLocked(false);
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose, step]);
  return createPortal(
    <div className="room-lightbox" role="dialog" aria-modal="true" aria-label={`${name} photos`} data-lenis-prevent>
      <div className="room-lightbox__top">
        <p className="room-lightbox__count">
          {index + 1} / {photos.length}
        </p>
        <button ref={closeRef} type="button" className="room-lightbox__close" aria-label="Close photos" onClick={onClose}>
          <img src={closeIcon} width={24} height={24} alt="" />
        </button>
      </div>
      <div className="room-lightbox__stage">
        <button type="button" className="room-lightbox__arrow" aria-label="Previous photo" onClick={() => step(-1)}>
          <img loading="lazy" decoding="async" src={arrowWhite} width={24} height={24} alt="" style={{ transform: 'scaleX(-1)' }} />
        </button>
        <img loading="lazy" decoding="async" key={index} className="room-lightbox__image" src={photos[index]} alt={`${name}, photo ${index + 1}`} />
        <button type="button" className="room-lightbox__arrow" aria-label="Next photo" onClick={() => step(1)}>
          <img loading="lazy" decoding="async" src={arrowWhite} width={24} height={24} alt="" />
        </button>
      </div>
      <div className="room-lightbox__thumbs">
        {photos.map((p, i) => (
          <button
            key={p}
            type="button"
            className={`room-lightbox__thumb${i === index ? ' is-current' : ''}`}
            aria-label={`Photo ${i + 1}`}
            aria-current={i === index}
            onClick={() => setIndex(i)}
          >
            <img loading="lazy" decoding="async" src={p} alt="" />
          </button>
        ))}
      </div>
    </div>,
    document.body,
  );
}

