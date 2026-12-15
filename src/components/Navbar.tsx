import { useState } from 'react';
import { Menu, X, ShoppingBag, User, ShieldCheck } from 'lucide-react';
import { BrandCrest } from './BrandCrest';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import type { AppRoute } from '../types/marketplace';

interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute, params?: Record<string, string>) => void;
}

export function Navbar({ currentRoute, onNavigate }: NavbarProps) {
  const { user, isAdmin } = useAuth();
  const { totalCount } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { label: string; route: AppRoute }[] = [
    { label: 'Home', route: 'home' },
    { label: 'Marketplace', route: 'products' },
    { label: 'Sell Product', route: 'sell-product' },
    { label: 'Orders', route: 'orders' },
    ...(user
      ? [
          {
            label: isAdmin ? 'Admin' : 'Dashboard',
            route: (isAdmin ? 'admin-dashboard' : 'buyer-dashboard') as AppRoute,
          },
        ]
      : []),
  ];

  const handleLink = (route: AppRoute) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-40 glass-header">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Single-line brand mark */}
        <button
          type="button"
          onClick={() => handleLink('home')}
          className="flex items-center gap-3 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded-lg"
        >
          <BrandCrest className="h-7 w-auto" />
          <span className="font-display font-bold text-base sm:text-lg tracking-tight text-white">
            KUJ Marketplace
          </span>
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          {navItems.map((item) => {
            const active = currentRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleLink(item.route)}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer border-b-2 ${
                  active
                    ? 'text-emerald-300 border-emerald-400'
                    : 'text-emerald-100/75 border-transparent hover:text-white hover:border-white/30'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary actions (Cart + Account) */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleLink('cart')}
            aria-label={`Shopping cart with ${totalCount} items`}
            className="relative inline-flex items-center gap-2 px-3 py-2 rounded-lg glass-surface text-sm font-medium text-emerald-50 hover:border-emerald-400/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-emerald-300" />
            <span className="hidden sm:inline">Cart</span>
            <span className="font-mono-tabular text-xs text-amber-300 font-semibold">
              ({totalCount})
            </span>
          </button>

          {user ? (
            <button
              type="button"
              onClick={() => handleLink(isAdmin ? 'admin-dashboard' : 'buyer-dashboard')}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-lg btn-primary-glass text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isAdmin ? <ShieldCheck className="w-4 h-4" /> : <User className="w-4 h-4" />}
              <span className="max-w-[120px] truncate">
                {user.displayName || 'Account'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleLink('login')}
              className="hidden sm:inline-flex items-center px-4 py-2 rounded-lg btn-primary-glass text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="md:hidden p-2 rounded-lg glass-surface text-emerald-100 hover:text-white cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden glass-panel border-t border-white/10 px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.route}
              type="button"
              onClick={() => handleLink(item.route)}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                currentRoute === item.route
                  ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30'
                  : 'text-emerald-100/80 hover:bg-white/5'
              }`}
            >
              {item.label}
            </button>
          ))}
          {user ? (
            <button
              type="button"
              onClick={() => handleLink('seller-dashboard')}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-amber-200 hover:bg-white/5 cursor-pointer"
            >
              Seller Workspace
            </button>
          ) : (
            <div className="pt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleLink('login')}
                className="px-4 py-2.5 rounded-lg glass-surface text-sm font-medium text-white cursor-pointer"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => handleLink('register')}
                className="px-4 py-2.5 rounded-lg btn-primary-glass text-sm font-medium cursor-pointer"
              >
                Join Now
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
