import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Search, Plus, SlidersHorizontal, ArrowRight, RefreshCw } from 'lucide-react';
import { fetchAvailableProducts } from '../firebase/services';
import { useCart } from '../context/CartContext';
import { AnimatedProductCard } from '../components/AnimatedProductCard';
import type { AppRoute, Product } from '../types/marketplace';

interface ProductsPageProps {
  initialSearch?: string;
  initialCategory?: string;
  onNavigate: (route: AppRoute, params?: Record<string, string>) => void;
}

const CATEGORY_TABS = ['All', 'Books', 'Electronics', 'Fashion', 'Hostel', 'Food', 'Furniture', 'Others'];

export function ProductsPage({
  initialSearch = '',
  initialCategory = '',
  onNavigate,
}: ProductsPageProps) {
  const { addItem } = useCart();
  const prefersReduced = useReducedMotion();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory || 'All');
  const [sortBy, setSortBy] = useState<'newest' | 'price-asc' | 'price-desc'>('newest');
  const [addedId, setAddedId] = useState<string | null>(null);

  useEffect(() => {
    setSearchTerm(initialSearch);
  }, [initialSearch]);

  useEffect(() => {
    setSelectedCategory(initialCategory || 'All');
  }, [initialCategory]);

  const loadProducts = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchAvailableProducts();
      setProducts(list);
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Unable to load marketplace products.';
      let friendly = raw;
      try {
        const parsed = JSON.parse(raw) as { error?: string };
        friendly = parsed.error || raw;
      } catch {
        // plain error string
      }
      if (friendly.includes('Missing or insufficient permissions')) {
        friendly = 'Unable to load products right now due to database permissions. Please try again.';
      }
      setError(friendly);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const filteredProducts = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    const cat = selectedCategory.toLowerCase();

    const list = products.filter((p) => {
      const matchesSearch =
        !query ||
        p.productName.toLowerCase().includes(query) ||
        p.productCategory.toLowerCase().includes(query) ||
        p.productDescription.toLowerCase().includes(query) ||
        p.sellerName.toLowerCase().includes(query);

      const matchesCat = cat === 'all' || !cat || p.productCategory.toLowerCase() === cat;
      return matchesSearch && matchesCat;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.productPrice - b.productPrice);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.productPrice - a.productPrice);
    }
    return list;
  }, [products, searchTerm, selectedCategory, sortBy]);

  const handleAddToCart = (product: Product) => {
    addItem(product, 1);
    setAddedId(product.id);
    setTimeout(() => setAddedId(null), 1200);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Header Banner */}
      <motion.section
        initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className="glass-hero-transparent rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
      >
        <div className="lg:col-span-7 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
            KUJ Digital Marketplace
          </p>
          <motion.h1
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            whileHover={prefersReduced ? undefined : { x: 6, scale: 1.015 }}
            className="font-display text-3xl sm:text-4xl font-bold bg-gradient-to-r from-white/95 via-emerald-50/85 to-amber-100/90 bg-clip-text text-transparent drop-shadow-[0_2px_12px_rgba(0,0,0,0.65)] inline-block cursor-default"
          >
            Discover Student Products
          </motion.h1>
          <p className="text-sm text-emerald-100/80 max-w-2xl">
            Browse real-time listings posted by Kampala University Jinja students. All prices are listed in Ugandan Shillings (UGX).
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => onNavigate('sell-product')}
              className="btn-gold-glass rounded-xl px-5 py-3 text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Sell a Product</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 grid grid-cols-2 gap-3">
          <div className="relative h-32 rounded-xl overflow-hidden border border-white/15">
            <img
              src="/assets/aistudio/books_3de92ade.jpg"
              alt="Kampala University campus exhibition table"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
          </div>
          <div className="relative h-32 rounded-xl overflow-hidden border border-white/15">
            <img
              src="/assets/aistudio/study_d9393ab1.jpg"
              alt="Kampala University students browsing textbooks"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
          </div>
        </div>
      </motion.section>

      {/* Search & Filter Toolbar */}
      <section className="glass-surface rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-emerald-300/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search books, electronics, fashion, or seller..."
              aria-label="Search marketplace products"
              className="w-full glass-input rounded-xl pl-10 pr-4 py-2.5 text-sm"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <SlidersHorizontal className="w-4 h-4 text-emerald-300/75 hidden sm:block" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'price-asc' | 'price-desc')}
              aria-label="Sort products"
              className="glass-input rounded-xl px-3.5 py-2.5 text-sm cursor-pointer"
            >
              <option value="newest">Newest First</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>

            <button
              type="button"
              onClick={loadProducts}
              title="Refresh listings"
              className="p-2.5 rounded-xl glass-surface text-emerald-100 hover:text-white cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Category Filter Segmented Controls */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORY_TABS.map((cat) => {
            const active = selectedCategory.toLowerCase() === cat.toLowerCase();
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                    : 'text-emerald-100/70 hover:text-white hover:bg-white/5 border border-transparent'
                }`}
              >
                {cat === 'Hostel' ? 'Hostel Items' : cat}
              </button>
            );
          })}
        </div>
      </section>

      {/* Product Grid */}
      {error ? (
        <div className="glass-panel rounded-2xl p-8 text-center space-y-4">
          <p className="text-red-300 text-sm">{error}</p>
          <button
            type="button"
            onClick={loadProducts}
            className="btn-primary-glass rounded-xl px-5 py-2.5 text-sm font-medium cursor-pointer"
          >
            Try Again
          </button>
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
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
      ) : filteredProducts.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center space-y-4">
          <h2 className="font-display text-xl font-semibold text-white">
            No matching products found
          </h2>
          <p className="text-sm text-emerald-100/70 max-w-md mx-auto">
            Try clearing your search filter or be the first student to list an item in this category.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {(searchTerm || selectedCategory !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setSelectedCategory('All');
                }}
                className="px-4 py-2.5 rounded-xl glass-surface text-sm font-medium text-white cursor-pointer"
              >
                Clear Filters
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('sell-product')}
              className="btn-primary-glass rounded-xl px-5 py-2.5 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Post a Product</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product, index) => (
            <AnimatedProductCard
              key={product.id}
              product={product}
              index={index}
              isAdded={addedId === product.id}
              onAdd={handleAddToCart}
              onNavigate={onNavigate}
              detailsLabel="View Details"
              emptyDescription="Available for campus pickup or delivery."
            />
          ))}
        </div>
      )}
    </div>
  );
}
