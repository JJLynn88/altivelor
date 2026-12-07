import { lazyWithRetry as lazy } from './lib/lazy-with-retry';
import { RouteObject, Navigate } from 'react-router';
import HomePage from './pages/index';

const AircraftExchangePage = lazy(() => import('./pages/aircraft-exchange'));
const AircraftDetailPage = lazy(() => import('./pages/aircraft-exchange/[id]'));
const AircraftComparePage = lazy(() => import('./pages/aircraft-exchange/compare'));
const OwnershipIntelligencePage = lazy(() => import('./pages/ownership-intelligence'));
const CharterNetworkPage = lazy(() => import('./pages/charter-network'));
const ExchangeLandingPage = lazy(() => import('./pages/exchange/index'));
const ExchangeBuyerPage = lazy(() => import('./pages/exchange/buyer'));
const ExchangeSellerPage = lazy(() => import('./pages/exchange/seller'));
const ExchangeMandatesPage = lazy(() => import('./pages/exchange/mandates'));
const EscrowSettlementPage = lazy(() => import('./pages/escrow-settlement'));
const AircraftModelsPage = lazy(() => import('./pages/aircraft-models'));
const TransactionRoomPage = lazy(() => import('./pages/transaction-room'));
const PartnerAlliancePage = lazy(() => import('./pages/partner-alliance'));
const PrivateOfficePage = lazy(() => import('./pages/private-office'));
const MarketIntelligencePage = lazy(() => import('./pages/market-intelligence'));
const MissionStudioPage = lazy(() => import('./pages/mission-studio'));
const VirtualShowroomPage = lazy(() => import('./pages/virtual-showroom'));
const ShowroomDetailPage = lazy(() => import('./pages/virtual-showroom/[id]'));
const ShowroomComparePage = lazy(() => import('./pages/virtual-showroom/compare'));
const AuthPage = lazy(() => import('./pages/auth/AuthPage'));
const MyAltivelorPage = lazy(() => import('./pages/my-altivelor'));
const MediaManagementPage = lazy(() => import('./pages/admin/media-management'));
const VerifyPage = lazy(() => import('./pages/verify'));
const DemoCreditsPage = lazy(() => import('./pages/demo-credits'));
const AviationCompletenessPage = lazy(() => import('./pages/admin/aviation-completeness'));
const PrivateViewingInbox = lazy(() => import('./pages/admin/private-viewings'));
const CommercialReadiness = lazy(() => import("./pages/admin/commercial-readiness"));

// Eager import so renderToString doesn't hit a Suspense boundary on 404 routes
// and abort to client rendering. The prod 404 page is tiny; the dev-tools
// variant stays lazy because it pulls in dev-only code we don't want in
// production bundles.
import ProdNotFoundPage from './pages/_404';

const NotFoundPage = ProdNotFoundPage;

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <HomePage />,
  },
  {
    path: '/aircraft-exchange',
    element: <AircraftExchangePage />,
  },
  {
    path: '/aircraft-exchange/compare',
    element: <AircraftComparePage />,
    loader: async (args) => (await import('./pages/aircraft-exchange/compare')).loader(args),
  },
  {
    path: '/aircraft-exchange/:id',
    element: <AircraftDetailPage />,
    loader: async (args) => (await import('./pages/aircraft-exchange/[id]')).loader(args),
  },
  {
    path: '/demo-credits',
    element: <DemoCreditsPage />,
  },
  {
    path: '/ownership-intelligence',
    element: <OwnershipIntelligencePage />,
  },
  {
    path: '/charter-network',
    element: <CharterNetworkPage />,
  },
  {
    path: '/exchange',
    element: <ExchangeLandingPage />,
  },
  {
    path: '/aircraft-models',
    element: <AircraftModelsPage />,
  },
  {
    path: '/transaction-room',
    element: <TransactionRoomPage />,
  },
  {
    path: '/partner-alliance',
    element: <PartnerAlliancePage />,
  },
  {
    path: '/exchange/buyer',
    element: <ExchangeBuyerPage />,
  },
  {
    path: '/exchange/seller',
    element: <ExchangeSellerPage />,
  },
  {
    path: '/exchange/mandates',
    element: <ExchangeMandatesPage />,
  },
  {
    path: '/escrow-settlement',
    element: <EscrowSettlementPage />,
  },
  {
    path: '/private-office',
    element: <PrivateOfficePage />,
  },
  {
    path: '/market-intelligence',
    element: <MarketIntelligencePage />,
  },
  {
    path: '/mission-studio',
    element: <MissionStudioPage />,
  },
  {
    path: '/virtual-showroom',
    element: <VirtualShowroomPage />,
  },
  {
    path: '/virtual-showroom/compare',
    element: <ShowroomComparePage />,
  },
  {
    path: '/virtual-showroom/:id',
    element: <ShowroomDetailPage />,
  },
  // Auth routes — all three paths render the same AuthPage component
  {
    path: '/login',
    element: <AuthPage mode="login" />,
  },
  {
    path: '/signup',
    element: <AuthPage mode="signup" />,
  },
  {
    path: '/client-login',
    element: <AuthPage mode="login" />,
  },
  {
    path: '/my-altivelor',
    element: <MyAltivelorPage />,
  },
  {
    path: '/verify/:subjectId',
    element: <VerifyPage />,
  },
  // Admin routes — not linked from public navigation; noindex
  {
    path: '/admin/media-management',
    element: <MediaManagementPage />,
  },
  {
    path: '/admin/aviation-completeness',
    element: <AviationCompletenessPage />,
  },
  ...(import.meta.env.VITE_PRIVATE_VIEWING_STAGE === 'true' ? [{
    path: '/admin/private-viewings',
    element: <PrivateViewingInbox />,
  }] : []),
  {
    path: '/admin/commercial-readiness',
    element: <CommercialReadiness />,
  },
  // Redirect legacy /sell-aircraft links to the seller registration form
  {
    path: '/sell-aircraft',
    element: <Navigate to="/exchange/seller" replace />,
  },
  {
    id: 'airo-not-found',
    path: '*',
    element: <NotFoundPage />,
  },
];

// Types for type-safe navigation
export type Path = '/' | '/aircraft-exchange' | '/aircraft-exchange/compare' | '/virtual-showroom' | '/virtual-showroom/compare';

export type Params = Record<string, string | undefined>;
