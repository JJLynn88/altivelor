import { RouteObject, Navigate } from 'react-router';
import HomePage from './pages/index';
import AircraftExchangePage from './pages/aircraft-exchange';
import AircraftDetailPage, { loader as aircraftDetailLoader } from './pages/aircraft-exchange/[id]';
import AircraftComparePage, { loader as aircraftCompareLoader } from './pages/aircraft-exchange/compare';
import OwnershipIntelligencePage from './pages/ownership-intelligence';
import CharterNetworkPage from './pages/charter-network';
import ExchangeLandingPage from './pages/exchange/index';
import ExchangeBuyerPage from './pages/exchange/buyer';
import ExchangeSellerPage from './pages/exchange/seller';
import ExchangeMandatesPage from './pages/exchange/mandates';
import EscrowSettlementPage from './pages/escrow-settlement';
import PrivateOfficePage from './pages/private-office';
import MarketIntelligencePage from './pages/market-intelligence';
import MissionStudioPage from './pages/mission-studio';
import VirtualShowroomPage from './pages/virtual-showroom';
import ShowroomDetailPage from './pages/virtual-showroom/[id]';
import ShowroomComparePage from './pages/virtual-showroom/compare';
import AuthPage from './pages/auth/AuthPage';
import MyAltivelorPage from './pages/my-altivelor';
import MediaManagementPage from './pages/admin/media-management';
import AviationCompletenessPage from './pages/admin/aviation-completeness';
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
    loader: aircraftCompareLoader,
  },
  {
    path: '/aircraft-exchange/:id',
    element: <AircraftDetailPage />,
    loader: aircraftDetailLoader,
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
  // Admin routes — not linked from public navigation; noindex
  {
    path: '/admin/media-management',
    element: <MediaManagementPage />,
  },
  {
    path: '/admin/aviation-completeness',
    element: <AviationCompletenessPage />,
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
