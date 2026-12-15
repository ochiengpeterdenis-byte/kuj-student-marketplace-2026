import { BrandCrest } from './BrandCrest';
import type { AppRoute } from '../types/marketplace';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="relative z-10 border-t border-white/10 bg-black/25 backdrop-blur-xl mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <BrandCrest className="h-8 w-auto" />
          <div>
            <p className="font-display font-semibold text-white">
              Kampala University Jinja Student Marketplace
            </p>
            <p className="text-xs text-emerald-100/60 mt-0.5">
              Connecting students through campus digital commerce · UGX Currency
            </p>
          </div>
        </div>

        <nav className="flex flex-wrap items-center gap-5 text-sm text-emerald-100/75">
          <button type="button" onClick={() => onNavigate('products')} className="hover:text-white cursor-pointer">
            Marketplace
          </button>
          <button type="button" onClick={() => onNavigate('sell-product')} className="hover:text-white cursor-pointer">
            Sell Item
          </button>
          <button type="button" onClick={() => onNavigate('orders')} className="hover:text-white cursor-pointer">
            My Orders
          </button>
          <button type="button" onClick={() => onNavigate('buyer-dashboard')} className="hover:text-white cursor-pointer">
            Buyer Account
          </button>
          <button type="button" onClick={() => onNavigate('seller-dashboard')} className="hover:text-white cursor-pointer">
            Seller Hub
          </button>
        </nav>

        <div className="text-xs text-emerald-100/65 space-y-1 md:text-right">
          <p>
            © 2026 KUJ Student Marketplace ·{' '}
            <a
              href="mailto:www.ochiengdenis@gmail.com"
              className="text-emerald-200 hover:text-white underline-offset-2 hover:underline"
            >
              www.ochiengdenis@gmail.com
            </a>
          </p>
          <p className="flex flex-wrap items-center gap-2 md:justify-end">
            <span>Call / WhatsApp:</span>
            <a
              href="tel:+256749797062"
              className="font-mono-tabular text-amber-300 hover:text-amber-200"
            >
              +256749797062
            </a>
            <span className="text-white/30" aria-hidden="true">·</span>
            <a
              href="https://wa.me/256749797062"
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-300 hover:text-emerald-200"
            >
              WhatsApp
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
