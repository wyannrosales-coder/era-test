import { lazy } from 'react';
import { OFFERS } from '../components/promotions/promotionsData';
import { PageTitle } from '../lib/title';
import NotFoundPage from '../pages/NotFoundPage';

const PromoDetailPage = lazy(() => import('../pages/PromoDetailPage'));

/** An offer's page, /promotions/<offer>. The offers load with this page. */
export default function PromoRoute({ path }: { path: string }) {
  const offer = OFFERS.find((o) => path === `/promotions/${o.id}`);
  if (!offer) return <NotFoundPage />;
  return (
    <>
      <PageTitle page={offer.title} />
      <PromoDetailPage key={path} offer={offer} />
    </>
  );
}
