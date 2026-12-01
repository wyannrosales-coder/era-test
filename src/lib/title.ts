import { useEffect } from 'react';

const SITE = 'EPIISOD';
const HOME = 'EPIISOD — Thoughtfully designed student living';

/** The browser tab's title for a page: "<page> | EPIISOD", or the site's own on the homepage. */
export function usePageTitle(page?: string) {
  useEffect(() => {
    document.title = page ? `${page} | ${SITE}` : HOME;
  }, [page]);
}

/** Sets the tab title; renders nothing. */
export function PageTitle({ page }: { page?: string }) {
  usePageTitle(page);
  return null;
}
