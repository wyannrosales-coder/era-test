import { lazy } from 'react';
import { PROPERTIES } from '../components/locationData';
import { PROPERTY_PAGES } from '../components/property/propertyPages';
import { PageTitle } from '../lib/title';
import NotFoundPage from '../pages/NotFoundPage';

const PropertyPage = lazy(() => import('../pages/PropertyPage'));
const ComingSoonPage = lazy(() => import('../pages/ComingSoonPage'));
const RoomPage = lazy(() => import('../pages/RoomPage'));

/**
 * /locations/<property> and /locations/<property>/<room>. The properties' full content loads here,
 * with these pages, rather than with every page of the site.
 */
export default function LocationRoute({ path }: { path: string }) {
  // A room's page
  const roomMatch = path.match(/^(\/locations\/[^/]+)\/([^/]+)$/);
  if (roomMatch) {
    const owner = PROPERTIES.find((p) => p.href === roomMatch[1]);
    const content = owner && PROPERTY_PAGES[owner.id];
    const details = content?.roomDetails.find((d) => d.slug === roomMatch[2]);
    if (!owner || !content || !details) return <NotFoundPage />;
    const room = content.rooms.find((r) => r.id === details.roomId);
    return (
      <>
        <PageTitle page={room ? `${room.name} · ${owner.name}` : owner.name} />
        <RoomPage key={path} content={content} details={details} propertyHref={roomMatch[1]} />
      </>
    );
  }
  const property = PROPERTIES.find((p) => p.href === path);
  if (!property) return <NotFoundPage />;
  const content = PROPERTY_PAGES[property.id];
  const page = content ? (
    <PropertyPage content={content} />
  ) : property.comingSoon ? (
    <ComingSoonPage property={property} />
  ) : null;
  if (!page) return <NotFoundPage />;
  return (
    <>
      <PageTitle page={`${property.name}, ${property.city}`} />
      {page}
    </>
  );
}
