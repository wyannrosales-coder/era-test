import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import Nav from '../components/Nav';
import ChatWidget from '../components/chat/ChatWidget';
import AuthHost from '../components/auth/AuthHost';
import TourHost from '../components/tour/TourHost';
import '../styles/tokens.css';
import '../styles/type.css';
import '../styles/lux.css';
import '../styles/theme.css';
import '../styles/texture.css';
import '../styles/brand.css';
import { settings, subscribeSettings } from '../lib/prototypeSettings';
import albertLatin from '../assets/fonts/albert-sans-latin-normal.woff2';
import albertLatinItalic from '../assets/fonts/albert-sans-latin-italic.woff2';
import './navIsland.css';

/**
 * The site's navigation, mounted on a property's experience page.
 *
 * Experience pages (locations/<property>/experience/index.html) are hand-built pages, not
 * part of the React app, so they can keep their own scripts and animations. This small
 * entry gives them the very same <Nav> as every other page: change the nav once and the
 * experience pages follow. The page only needs <div id="site-nav"></div> and this script.
 */
/*
 * The experience page names its own faces (DM Sans and Libre Baskerville) all through its
 * stylesheets. With the Albert Sans font both names are pointed at Albert Sans, and with Mixed
 * only DM Sans (the text): these faces are declared after the page's own, so they win.
 */
const ALIAS_ID = 'brand-font-alias';
const syncBrandFonts = () => {
  const families = settings.font === 'albert' ? ['DM Sans', 'Libre Baskerville'] : settings.font === 'mixed' ? ['DM Sans'] : [];
  const key = families.join('|');
  const existing = document.getElementById(ALIAS_ID);
  if (existing?.dataset.families === key) return;
  existing?.remove();
  if (!families.length) return;
  // One face per weight (the browser only lets a later face replace one with the same descriptors)
  const face = (family: string, style: string, weight: number, url: string) =>
    `@font-face{font-family:'${family}';font-style:${style};font-weight:${weight};font-display:swap;src:url('${url}') format('woff2');}`;
  const style = document.createElement('style');
  style.id = ALIAS_ID;
  style.dataset.families = key;
  style.textContent = families
    .flatMap((f) =>
      [300, 400, 500, 600, 700].flatMap((w) => [face(f, 'normal', w, albertLatin), face(f, 'italic', w, albertLatinItalic)]),
    )
    .join('');
  document.head.appendChild(style);
};
syncBrandFonts();
subscribeSettings(syncBrandFonts);

const mount = document.getElementById('site-nav');
if (mount) {
  createRoot(mount).render(
    <StrictMode>
      <Nav />
    </StrictMode>,
  );
  // The floating enquiry pill, same as every other page
  const pillRoot = document.createElement('div');
  document.body.appendChild(pillRoot);
  createRoot(pillRoot).render(
    <>
      <ChatWidget />
      <AuthHost />
      <TourHost />
    </>,
  );
}
