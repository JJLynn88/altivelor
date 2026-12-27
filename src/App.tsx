import { lazy, Suspense, useEffect, useState } from 'react';
import { Outlet, isRouteErrorResponse, useRouteError, type RouteObject } from 'react-router';

import AiroErrorBoundary from '../export-plugins/AiroErrorBoundary';
import { AiroRouterProvider } from '../export-plugins/AiroRouterProvider';
import { createAiroBrowserRouter } from '../export-plugins/router-contract';
import CookieBannerErrorBoundary from '@/components/CookieBannerErrorBoundary';
import RootLayout from './layouts/RootLayout';
import Spinner from './components/Spinner';
import { routes } from './routes';

const CookieBanner = lazy(() =>
  import('@/components/CookieBanner').catch((error) => {
    console.warn('Failed to load CookieBanner:', error);
    return { default: () => null };
  })
);

const SpinnerFallback = () => (
  <div className="flex justify-center py-8 h-screen items-center">
    <Spinner />
  </div>
);

const rootElement = (
  <Suspense fallback={<SpinnerFallback />}>
    <RootLayout>
      <Outlet />
    </RootLayout>
  </Suspense>
);

// Wrap the agent-editable flat `routes` array in a layout route so ScrollRestoration
// + shared chrome live once above every page. Keeping the wrap here (instead of
// in routes.tsx) preserves the agent's simple flat-route contract. The dev
// boundary must live inside the route element so React Router doesn't replace it
// with its default route error UI before our boundary can catch render errors.
//
// `captureGlobalErrors={false}`: the ROOT boundary in main.tsx owns the global
// window.onerror/unhandledrejection handlers. This inner boundary only catches
// route render errors via componentDidCatch — installing window handlers here
// too would double-forward async errors and stack a second overlay.
function RouteRecovery() {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) {
    return (
      <main role="alert" className="min-h-screen bg-[hsl(var(--ivory))] text-[hsl(var(--navy))] flex items-center justify-center px-6">
        <section className="max-w-xl text-center">
          <p className="mb-6 text-xs uppercase tracking-[0.3em]">Altivelor</p>
          <h1 className="mb-5 text-4xl" style={{ fontFamily: 'var(--font-heading)' }}>We could not find that page.</h1>
          <p className="mb-8">The listing or page you requested is not available. It may have been withdrawn or the link may be incomplete.</p>
          <div className="flex flex-wrap justify-center gap-4">
            <a href="/aircraft-exchange" className="bg-[hsl(var(--navy))] px-6 py-3 text-white">Browse Aircraft Exchange</a>
            <a href="/" className="border border-[hsl(var(--navy))] px-6 py-3">Return home</a>
          </div>
        </section>
      </main>
    );
  }
  return (
    <main role="alert" className="min-h-screen bg-[hsl(var(--ivory))] text-[hsl(var(--navy))] flex items-center justify-center px-6">
      <section className="max-w-xl text-center">
        <p className="mb-6 text-xs uppercase tracking-[0.3em]">Altivelor</p>
        <h1 className="mb-5 text-4xl" style={{ fontFamily: 'var(--font-heading)' }}>This page is temporarily unavailable.</h1>
        <p className="mb-8">Please reload the page or return to the homepage to continue exploring.</p>
        <div className="flex flex-wrap justify-center gap-4">
          <button type="button" onClick={() => window.location.reload()} className="bg-[hsl(var(--navy))] px-6 py-3 text-white">Reload page</button>
          <a href="/" className="border border-[hsl(var(--navy))] px-6 py-3">Return home</a>
        </div>
      </section>
    </main>
  );
}

const routeTree: RouteObject[] = [
  {
    element:
      import.meta.env.MODE === 'development' ? (
        <AiroErrorBoundary captureGlobalErrors={false}>{rootElement}</AiroErrorBoundary>
      ) : (
        rootElement
      ),
    errorElement: <RouteRecovery />,
    children: routes,
  },
];

const router = createAiroBrowserRouter(routeTree, { notFoundRouteId: 'airo-not-found' });

const _virtualPageState = { lastPath: null as string | null };
router.subscribe((state) => {
  if (state.navigation.state !== 'idle') return;
  if (!window._allowCT) return;
  const { pathname } = state.location;
  if (pathname === _virtualPageState.lastPath) return;
  _virtualPageState.lastPath = pathname;
  window._signalsDataLayer = window._signalsDataLayer || [];
  window._signalsDataLayer.push({
    schema: 'add_virtual_page_view',
    version: 'v1',
    data: { virtualPath: pathname },
  });
});

export default function App() {
  // The server renders only the route tree (plus React Router's hydration script), so the
  // banner must mount after hydration. Rendering it on the first client pass adds a Suspense
  // boundary the server HTML does not contain and forces React to discard the server markup.
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  return (
    <>
      <AiroRouterProvider router={router} />
      {/*
        CookieBanner reads document.cookie and subscribes to browser events.
        App.tsx is client-only (entry-server.tsx renders the route tree
        directly without importing App), so no SSR gate is needed here.
      */}
      {hydrated && (
        <CookieBannerErrorBoundary>
          <Suspense fallback={null}>
            <CookieBanner />
          </Suspense>
        </CookieBannerErrorBoundary>
      )}
    </>
  );
}
