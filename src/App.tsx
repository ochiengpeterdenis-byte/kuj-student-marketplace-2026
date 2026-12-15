import { useCallback, useEffect, useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { ProductsPage } from './pages/ProductsPage';
import { ProductDetailsPage } from './pages/ProductDetailsPage';
import { SellProductPage } from './pages/SellProductPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrdersPage } from './pages/OrdersPage';
import { AuthPage } from './pages/AuthPages';
import { BuyerDashboardPage } from './pages/BuyerDashboardPage';
import { SellerDashboardPage } from './pages/SellerDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import type { AppRoute } from './types/marketplace';

interface RouteState {
  route: AppRoute;
  params: Record<string, string>;
}

const VALID_ROUTES: AppRoute[] = [
  'home',
  'products',
  'product-details',
  'sell-product',
  'cart',
  'checkout',
  'orders',
  'login',
  'register',
  'buyer-dashboard',
  'seller-dashboard',
  'admin-dashboard',
];

function parseInitialRoute(): RouteState {
  const hash = window.location.hash.replace(/^#\/?/, '');
  if (hash) {
    const [pathPart, queryPart] = hash.split('?');
    const candidate = pathPart as AppRoute;
    const params: Record<string, string> = {};
    if (queryPart) {
      new URLSearchParams(queryPart).forEach((v, k) => {
        params[k] = v;
      });
    }
    if (VALID_ROUTES.includes(candidate)) {
      return { route: candidate, params };
    }
  }

  const searchParams = new URLSearchParams(window.location.search);
  const queryRoute = searchParams.get('route') as AppRoute | null;
  if (queryRoute && VALID_ROUTES.includes(queryRoute)) {
    const params: Record<string, string> = {};
    searchParams.forEach((v, k) => {
      if (k !== 'route') params[k] = v;
    });
    return { route: queryRoute, params };
  }

  return { route: 'home', params: {} };
}

const CAMPUS_BACKGROUNDS = [
  '/assets/aistudio/campus_6e62289c.jpg',
  '/assets/aistudio/study_d9393ab1.jpg',
  '/assets/aistudio/vinka_4eca2692.jpg',
];

function MarketplaceShell() {
  const [routeState, setRouteState] = useState<RouteState>(() => parseInitialRoute());
  const [bgIndex, setBgIndex] = useState(0);

  const navigate = useCallback((route: AppRoute, params: Record<string, string> = {}) => {
    setRouteState({ route, params });
    const search = new URLSearchParams(params).toString();
    const nextHash = `#/${route}${search ? `?${search}` : ''}`;
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setRouteState(parseInitialRoute());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setBgIndex((prev) => (prev + 1) % CAMPUS_BACKGROUNDS.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, []);

  const { route, params } = routeState;
  const isHome = route === 'home';

  return (
    <div className="relative min-h-screen flex flex-col">
      <div className="kuj-ambient-canvas" aria-hidden="true">
        {CAMPUS_BACKGROUNDS.map((src, idx) => (
          <img
            key={src}
            src={src}
            alt=""
            referrerPolicy="no-referrer"
            className={`absolute inset-0 w-full h-full object-cover object-center transition-all duration-1000 ease-in-out ${
              idx === bgIndex
                ? isHome
                  ? 'opacity-75 scale-100'
                  : 'opacity-25 scale-100'
                : 'opacity-0 scale-105'
            }`}
          />
        ))}
        <div
          className={`absolute inset-0 transition-colors duration-700 ${
            isHome
              ? 'bg-gradient-to-b from-[#06130c]/30 via-[#07160e]/50 to-[#06130c]/82'
              : 'bg-gradient-to-b from-[#06130c]/75 via-[#07160e]/85 to-[#06130c]/94'
          }`}
        />
        <div className="kuj-ambient-grid" />
      </div>

      <Navbar currentRoute={route} onNavigate={navigate} />

      <main className="relative z-10 flex-1">
        {route === 'home' && <HomePage onNavigate={navigate} />}
        {route === 'products' && (
          <ProductsPage
            initialSearch={params.search || ''}
            initialCategory={params.category || ''}
            onNavigate={navigate}
          />
        )}
        {route === 'product-details' && (
          <ProductDetailsPage productId={params.id || ''} onNavigate={navigate} />
        )}
        {route === 'sell-product' && <SellProductPage onNavigate={navigate} />}
        {route === 'cart' && <CartPage onNavigate={navigate} />}
        {route === 'checkout' && <CheckoutPage onNavigate={navigate} />}
        {route === 'orders' && <OrdersPage onNavigate={navigate} />}
        {route === 'login' && <AuthPage mode="login" onNavigate={navigate} />}
        {route === 'register' && <AuthPage mode="register" onNavigate={navigate} />}
        {route === 'buyer-dashboard' && <BuyerDashboardPage onNavigate={navigate} />}
        {route === 'seller-dashboard' && <SellerDashboardPage onNavigate={navigate} />}
        {route === 'admin-dashboard' && <AdminDashboardPage onNavigate={navigate} />}
      </main>

      <Footer onNavigate={navigate} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <CartProvider>
          <MarketplaceShell />
        </CartProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
