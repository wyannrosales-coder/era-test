import { lazy, Suspense, useEffect, useState } from 'react';
import { onTourRequest, type TourRequest } from '../../lib/tour';

const TourDialog = lazy(() => import('./TourDialog'));

/**
 * Book a tour: a short form over the page. Mounted once per page; opened by `openTour()`
 * (lib/tour.ts) from any Book a tour link, with the property filled in when it's known.
 * The form's code loads the first time it's opened.
 */
export default function TourHost() {
  const [req, setReq] = useState<TourRequest | null>(null);
  useEffect(() => onTourRequest(setReq), []);
  return req ? (
    <Suspense fallback={null}>
      <TourDialog req={req} onClose={() => setReq(null)} />
    </Suspense>
  ) : null;
}
