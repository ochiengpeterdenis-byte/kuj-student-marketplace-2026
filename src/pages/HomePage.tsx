import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Search, ArrowRight, BookOpen, Laptop, Shirt, BedDouble, Utensils, Package, Shield, Users, CreditCard } from 'lucide-react';
import { fetchAvailableProducts } from '../firebase/services';
import { useCart } from '../context/CartContext';
import { AnimatedProductCard } from '../components/AnimatedProductCard';
import type { AppRoute, Product } from '../types/marketplace';

interface HomePageProps {
  onNavigate: (route: AppRoute, params?: Record<string, string>) => void;
}

const CATEGORIES = [
  { name: 'Books', label: 'Academic Books', desc: 'Textbooks, notes & revision guides', icon: BookOpen },
  { name: 'Electronics', label: 'Electronics', desc: 'Laptops, headphones & chargers', icon: Laptop },
  { name: 'Fashion', label: 'Fashion', desc: 'Campus wear, shoes & bags', icon: Shirt },
  { name: 'Hostel', label: 'Hostel Items', desc: 'Bedding, kettles & storage', icon: BedDouble },
  { name: 'Food', label: 'Food & Snacks', desc: 'Fresh meals & hostel provisions', icon: Utensils },
  { name: 'Others', label: 'Other Essentials', desc: 'Backpacks, stationery & gear', icon: Package },
];

export function HomePage({ onNavigate }: HomePageProps) {
  const { addItem } = useCart();
  const prefersReduced = useReducedMotion();
  const [searchQuery, setSearchQuery] = useState('');
  const [featured, setFeatured] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [addedId, setAddedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchAvailableProducts()
      .then((products) => {
        if (active) setFeatured(products.slice(0, 6));
      })
      .catch(() => {
        if (active) setFeatured([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigate('products', searchQuery.trim() ? { search: searchQuery.trim() } : undefined);
  };

  const handleAdd = (product: Product) => {
    addItem(product, 1);
    setAddedId(product.id);
    setTimeout(() => setAddedId(null), 1200);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 lg:py-16 space-y-20">
      {/* Section 1: Transparent Morphism Hero Focal Point */}
      <motion.section
        initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 22, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        className="glass-hero-transparent rounded-3xl p-8 sm:p-12 lg:p-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center"
      >
        <div className="lg:col-span-7 space-y-6 perspective-1000">
          <motion.p
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="text-xs font-semibold tracking-wider uppercase text-amber-300 drop-shadow-[0_1px_6px_rgba(0,0,0,0.6)]"
          >
            Kampala University Jinja Campus
          </motion.p>

          <motion.div
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            whileHover={
              prefersReduced
                ? undefined
                : {
                    scale: 1.018,
                    y: -3,
                    rotateX: 3,
                    rotateY: -2,
                  }
            }
            className="group/heading relative overflow-hidden glass-heading-plate preserve-3d rounded-2xl px-5 py-4 sm:px-6 sm:py-5 cursor-default transition-colors duration-300 hover:border-white/35"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -translate-x-full group-hover/heading:translate-x-full transition-transform duration-1000 ease-out bg-gradient-to-r from-transparent via-white/15 to-transparent"
            />
            <h1 className="relative font-display text-4xl sm:text-5xl lg:text-[3.35rem] font-bold tracking-tight leading-[1.08] [text-wrap:balance] bg-gradient-to-br from-white/90 via-emerald-50/75 to-amber-100/85 bg-clip-text text-transparent drop-shadow-[0_2px_14px_rgba(0,0,0,0.7)] transition-all duration-300 group-hover/heading:from-white group-hover/heading:via-emerald-100/90 group-hover/heading:to-amber-200">
              Buy, Sell & Exchange Within the KUJ Community.
            </h1>
          </motion.div>

          <motion.p
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="text-base sm:text-lg text-white/90 max-w-2xl leading-relaxed drop-shadow-[0_1px_10px_rgba(0,0,0,0.65)]"
          >
            A trusted campus marketplace built for Kampala University students to trade books,
            electronics, fashion, and hostel essentials with transparent UGX pricing.
          </motion.p>

          <motion.form
            onSubmit={handleSearch}
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col sm:flex-row gap-3 pt-2 max-w-xl"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-emerald-300/80 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search books, laptops, hostel items..."
                className="w-full glass-input rounded-xl pl-11 pr-4 py-3.5 text-sm"
              />
            </div>
            <button
              type="submit"
              className="btn-primary-glass rounded-xl px-6 py-3.5 text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Search Marketplace</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </motion.form>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('products')}
              className="text-sm font-semibold text-emerald-200 hover:text-emerald-100 inline-flex items-center gap-1.5 cursor-pointer drop-shadow-[0_1px_6px_rgba(0,0,0,0.7)]"
            >
              <span>Browse all listings</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <span className="text-white/40" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onNavigate('sell-product')}
              className="text-sm font-semibold text-amber-300 hover:text-amber-200 cursor-pointer drop-shadow-[0_1px_6px_rgba(0,0,0,0.7)]"
            >
              List a product for sale
            </button>
          </div>
        </div>

        {/* Hero Campus Photo Showcase */}
        <div className="lg:col-span-5 space-y-3">
          <button
            type="button"
            onClick={() => onNavigate('products', { category: 'Books' })}
            className="group relative w-full h-56 sm:h-64 rounded-2xl overflow-hidden border border-white/20 block text-left cursor-pointer transition-transform duration-300 hover:-translate-y-1 hover:rotate-[0.6deg]"
          >
            <img
              src="/assets/aistudio/study_d9393ab1.jpg"
              alt="Kampala University students browsing textbooks on campus"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-amber-300">Campus Marketplace</p>
                <p className="font-display font-semibold text-white text-base">
                  Textbooks & Academic Supplies
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-white shrink-0" />
            </div>
          </button>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onNavigate('products', { category: 'Books' })}
              className="group relative h-32 rounded-2xl overflow-hidden border border-white/20 block text-left cursor-pointer transition-transform duration-300 hover:-translate-y-1 hover:-rotate-1"
            >
              <img
                src="/assets/aistudio/student_2a06543a.jpg"
                alt="Kampala University student reading at campus book shelf"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
              <p className="absolute bottom-3 left-3 right-3 text-xs font-semibold text-white">
                Study Materials
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('products')}
              className="group relative h-32 rounded-2xl overflow-hidden border border-white/20 block text-left cursor-pointer transition-transform duration-300 hover:-translate-y-1 hover:rotate-1"
            >
              <img
                src="/assets/aistudio/books_3de92ade.jpg"
                alt="Kampala University students and faculty at campus book and tech exhibition"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
              <p className="absolute bottom-3 left-3 right-3 text-xs font-semibold text-white">
                Campus Book Fair
              </p>
            </button>
          </div>
        </div>
      </motion.section>

      {/* Shop by Category Bar */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          return (
            <button
              key={cat.name}
              type="button"
              onClick={() => onNavigate('products', { category: cat.name })}
              className="glass-surface glass-surface-hover rounded-2xl p-4 text-left space-y-2 cursor-pointer"
            >
              <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center text-emerald-300">
                <Icon className="w-4 h-4" />
              </div>
              <div>
                <p className="font-display font-semibold text-sm text-white">{cat.label}</p>
                <p className="text-xs text-emerald-100/60 line-clamp-1 mt-0.5">{cat.desc}</p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Section 2: Featured Live Listings */}
      <section className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <motion.div
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            whileHover={prefersReduced ? undefined : { x: 6, scale: 1.01 }}
            className="cursor-default"
          >
            <p className="text-xs font-semibold tracking-wider uppercase text-emerald-300">
              Campus Collection
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1 drop-shadow-[0_2px_10px_rgba(0,0,0,0.5)]">
              Available From Fellow Students
            </h2>
          </motion.div>
          <button
            type="button"
            onClick={() => onNavigate('products')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl glass-surface glass-surface-hover text-sm font-medium text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Explore Marketplace</span>
            <ArrowRight className="w-4 h-4 text-emerald-300" />
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="glass-surface rounded-2xl overflow-hidden animate-pulse">
                <div className="h-52 bg-white/5" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-20 bg-white/10 rounded" />
                  <div className="h-5 w-3/4 bg-white/10 rounded" />
                  <div className="h-4 w-1/3 bg-white/10 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : featured.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featured.map((product, index) => (
              <AnimatedProductCard
                key={product.id}
                product={product}
                index={index}
                isAdded={addedId === product.id}
                onAdd={handleAdd}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        ) : (
          <div className="glass-panel rounded-2xl p-10 text-center space-y-4">
            <h3 className="font-display text-xl font-semibold text-white">
              The campus shelf is ready for your first listing
            </h3>
            <p className="text-sm text-emerald-100/70 max-w-md mx-auto">
              Be the first student to post a textbook, gadget, or hostel item to the live Firebase marketplace.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('sell-product')}
              className="btn-primary-glass rounded-xl px-6 py-3 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Post First Product</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </section>

      {/* Section 3: Why KUJ Marketplace + Seller CTA */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="glass-surface rounded-2xl p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center text-emerald-300">
              <Shield className="w-5 h-5" />
            </div>
            <h3 className="font-display font-semibold text-white">Secure Student Auth</h3>
            <p className="text-sm text-emerald-100/70 leading-relaxed">
              Protected by Firebase Authentication with student registration numbers and role-aware dashboards.
            </p>
          </div>
          <div className="glass-surface rounded-2xl p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center text-emerald-300">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="font-display font-semibold text-white">Campus Community</h3>
            <p className="text-sm text-emerald-100/70 leading-relaxed">
              Meet sellers directly around Jinja Campus or coordinate fast hostel collection via WhatsApp.
            </p>
          </div>
          <div className="glass-surface rounded-2xl p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center text-emerald-300">
              <CreditCard className="w-5 h-5" />
            </div>
            <h3 className="font-display font-semibold text-white">Flexible Payments</h3>
            <p className="text-sm text-emerald-100/70 leading-relaxed">
              Choose Cash on Collection or Mobile Money and generate printable order receipts anytime.
            </p>
          </div>
        </div>

        <div className="lg:col-span-4 glass-panel rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              Student Sellers
            </p>
            <h3 className="font-display text-2xl font-bold text-white">
              Have something to sell?
            </h3>
            <p className="text-sm text-emerald-100/75 leading-relaxed">
              Turn unused textbooks, electronics, or hostel supplies into instant cash within minutes.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('sell-product')}
            className="btn-gold-glass rounded-xl px-5 py-3.5 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Start Selling Now</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </div>
  );
}
