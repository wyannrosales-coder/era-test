import Nav from '../components/Nav';
import ComingSoonHero from '../components/property/ComingSoonHero';
import StayConnected from '../components/StayConnected';
import Footer from '../components/Footer';
import { PROPERTIES } from '../components/locationData';
import type { Property } from '../components/locationData';

/**
 * Page for a property that hasn't opened yet (Figma 539:23200): hero, then registering interest
 * in this property (with a way to the homes open now), then the footer.
 * The nav behaves as on the homepage; each section hands over to the next with parallax.
 */
export default function ComingSoonPage({ property }: { property: Property }) {
  const place = property.name.replace(/^EPIISOD\s+/, '');
  // Somewhere to live now: the open homes, the same city first
  const open = PROPERTIES.filter((p) => !p.comingSoon && p.href).sort(
    (a, b) => Number(b.city === property.city) - Number(a.city === property.city),
  );
  return (
    <>
      <Nav />
      <main>
        <ComingSoonHero property={property} />
        <StayConnected
          exitParallax
          title={
            <>
              Be first to <em className="medium">{place}</em>
            </>
          }
          lede={
            <>
              <p>
                {property.name} opens in {property.openingYear ?? 'the future'}. Register your interest and we’ll email you
                first when rooms open, with early-bird offers.
              </p>
              {open.length > 0 && (
                <p className="stay-connected__now">
                  Need a room sooner?{' '}
                  {open.map((p, i) => (
                    <span key={p.id}>
                      {i > 0 && ' or '}
                      <a href={p.href}>{p.name.replace(/^EPIISOD\s+/, '')}</a>
                    </span>
                  ))}{' '}
                  {open.length === 1 ? 'is' : 'are'} open now.
                </p>
              )}
            </>
          }
          submitLabel="Register interest"
          thanks={
            <>
              You’re on the <em>list</em>.
            </>
          }
        />
      </main>
      <Footer />
    </>
  );
}
