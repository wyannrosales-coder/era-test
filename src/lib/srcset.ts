/**
 * Smaller copies of the site's large photos. The build (optimizeImages in vite.config.ts) makes
 * 640 and 1280px copies of each one and registers them here under the photo's address; in
 * development nothing is registered and photos load at their one size.
 *
 *   <img src={photo} srcSet={srcSetFor(photo)} sizes="(max-width: 700px) 100vw, 50vw" />
 */
const sets = new Map<string, string>();

export function registerSrcSet(src: string, set: string) {
  sets.set(src, set);
}

/** The photo's sizes as a srcset, or undefined when it has only one. */
export const srcSetFor = (src: string | undefined) => (src ? sets.get(src) : undefined);
