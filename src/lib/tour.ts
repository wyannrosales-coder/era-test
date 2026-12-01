import type { MouseEvent } from 'react';

/**
 * "Book a tour": a short form over the page (components/tour/TourHost.tsx, mounted once per page).
 * Any Book a tour link opens it; without script the link still goes to the contact form, set to a tour.
 */
export type TourRequest = { propertyId?: string };

const listeners = new Set<(req: TourRequest) => void>();

export function openTour(req: TourRequest = {}) {
  listeners.forEach((f) => f(req));
}

export function onTourRequest(f: (req: TourRequest) => void) {
  listeners.add(f);
  return () => {
    listeners.delete(f);
  };
}

/** On a property's pages (/locations/<id>/…), that property. */
const fromPath = () => window.location.pathname.match(/^\/locations\/([^/]+)/)?.[1];

/**
 * Props for a Book a tour link: opens the form (for the property whose pages we're on, unless one
 * is given), with the contact page as the fallback.
 */
export function tourLink(propertyId?: string, after?: () => void) {
  return {
    href: `/contact?enquiry=tour${propertyId ? `&property=${propertyId}` : ''}`,
    onClick: (e: MouseEvent) => {
      // A new tab or window still opens the contact page
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0 || !listeners.size) return;
      e.preventDefault();
      after?.();
      openTour({ propertyId: propertyId ?? fromPath() });
    },
  };
}
