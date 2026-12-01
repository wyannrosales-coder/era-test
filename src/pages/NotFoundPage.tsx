import Nav from '../components/Nav';
import Footer from '../components/Footer';
import { PROPERTIES } from '../components/locationData';
import { usePageTitle } from '../lib/title';
import './NotFoundPage.css';

/** An address the site doesn't have: say so plainly, and offer the main ways on. */
export default function NotFoundPage() {
  usePageTitle('Page not found');
  const open = PROPERTIES.filter((p) => !p.comingSoon && p.href);
  return (
    <>
      <Nav tone="cream" />
      <main className="not-found">
        <p className="eyebrow">Page not found</p>
        <h1 className="type-h1 not-found__title">
          This page has <em>moved on</em>
        </h1>
        <p className="type-body-l not-found__text">
          The link may be old, or the address may have a typo. Here are some good places to start.
        </p>
        <ul className="not-found__links">
          <li>
            <a href="/">Home</a>
          </li>
          <li>
            <a href="/find-a-room">Find a room</a>
          </li>
          {open.map((p) => (
            <li key={p.id}>
              <a href={p.href}>{p.name}</a>
            </li>
          ))}
          <li>
            <a href="/faqs">FAQs</a>
          </li>
          <li>
            <a href="/contact">Contact us</a>
          </li>
        </ul>
      </main>
      <Footer />
    </>
  );
}
