import { lazy, Suspense, useEffect } from "react";
import { PageTitle } from "./lib/title";

// Each page loads on its own, so a visitor only downloads the code for the page they open
const HomePage = lazy(() => import("./pages/HomePage"));
const ContactPage = lazy(() => import("./pages/ContactPage"));
const BookingPage = lazy(() => import("./pages/BookingPage"));
const AccountPage = lazy(() => import("./pages/AccountPage"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
const PromotionsPage = lazy(() => import("./pages/PromotionsPage"));
const WhyPage = lazy(() => import("./pages/WhyPage"));
const ExperiencePage = lazy(() => import("./pages/ExperiencePage"));
const WaitlistPage = lazy(() => import("./pages/WaitlistPage"));
const FaqPage = lazy(() => import("./pages/FaqPage"));
const FindRoomPage = lazy(() => import("./pages/FindRoomPage"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));
// Pages with a lot of content (properties and rooms, blog posts, offers) look it up in their own
// chunk, so that content isn't downloaded with every other page
const LocationRoute = lazy(() => import("./routes/LocationRoute"));
const BlogRoute = lazy(() => import("./routes/BlogRoute"));
const PromoRoute = lazy(() => import("./routes/PromoRoute"));

/** Sends an old address to its replacement. */
function Redirect({ to }: { to: string }) {
  useEffect(() => {
    window.location.replace(to);
  }, [to]);
  return null;
}

/** Fixed pages: the page, and its name for the browser tab. */
const PAGES: Record<string, [React.ComponentType, string | undefined]> = {
  "": [HomePage, undefined],
  "/contact": [ContactPage, "Contact us"],
  "/booking": [BookingPage, "Your booking"],
  "/account": [AccountPage, "Your account"],
  "/about": [AboutPage, "About us"],
  "/promotions": [PromotionsPage, "Promotions"],
  "/why-epiisod": [WhyPage, "Why EPIISOD"],
  "/experience": [ExperiencePage, "The EPIISOD experience"],
  "/join-the-waitlist": [WaitlistPage, "Join the waitlist"],
  "/faqs": [FaqPage, "FAQs"],
  "/find-a-room": [FindRoomPage, "Find a room"],
};

/**
 * Pages are picked by URL path. Properties, rooms, blog posts and offers are matched by their
 * routes (src/routes); an address the site doesn't have shows "Page not found".
 */
function Route() {
  const path = window.location.pathname.replace(/\/+$/, "");
  const fixed = PAGES[path];
  if (fixed) {
    const [Page, title] = fixed;
    return (
      <>
        <PageTitle page={title} />
        <Page />
      </>
    );
  }
  // The Locations listing page is gone: every way to a property starts from the menu or Find a room
  if (path === "/locations") return <Redirect to="/find-a-room" />;
  if (path.startsWith("/locations/")) return <LocationRoute path={path} />;
  if (path === "/blog" || path.startsWith("/blog/")) return <BlogRoute path={path} />;
  if (path.startsWith("/promotions/")) return <PromoRoute path={path} />;
  return <NotFoundPage />;
}

export default function App() {
  // While a page's code loads, the screen holds the page colour (not a white flash); the page then
  // paints in one go
  return (
    <Suspense fallback={<div className="page-loading" aria-hidden />}>
      <Route />
    </Suspense>
  );
}
