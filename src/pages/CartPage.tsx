import { useEffect } from 'react';
import { ArrowLeft, ArrowRight, Minus, Plus, Trash2, ShoppingBag, Lock } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatUGX } from '../firebase/services';
import { ProductVisual } from '../components/ProductVisual';
import type { AppRoute } from '../types/marketplace';

interface CartPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function CartPage({ onNavigate }: CartPageProps) {
  const { items, subtotal, verifying, updateQuantity, removeItem, verifyCartWithFirestore } = useCart();

  useEffect(() => {
    verifyCartWithFirestore();
  }, [verifyCartWithFirestore]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
          KUJ Online Shopping
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
          My Shopping Cart
        </h1>
        <p className="text-sm text-emerald-100/75">
          Review your selected campus items before proceeding to checkout.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Cart Items Panel */}
        <section className="lg:col-span-8 glass-panel rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <h2 className="font-display text-lg font-semibold text-white">
              Shopping Items ({items.length})
            </h2>
            {verifying && (
              <span className="text-xs text-emerald-200/70">Verifying stock with Firestore...</span>
            )}
          </div>

          {items.length === 0 ? (
            <div className="py-12 text-center space-y-4">
              <div className="w-12 h-12 mx-auto rounded-2xl glass-surface flex items-center justify-center text-emerald-300">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="font-display text-lg font-semibold text-white">
                  Your cart is empty
                </h3>
                <p className="text-sm text-emerald-100/65">
                  Explore the marketplace and add student products to your cart.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('products')}
                className="btn-primary-glass rounded-xl px-5 py-2.5 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Explore Products</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {items.map((item) => (
                <article
                  key={item.id}
                  className="py-5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center gap-4 justify-between"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 border border-white/10">
                      <ProductVisual
                        imageUrl={item.imageUrl}
                        name={item.productName}
                        category={item.productCategory}
                        className="w-full h-full"
                      />
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs text-emerald-200/70">{item.productCategory}</p>
                      <h3 className="font-display font-semibold text-white">
                        {item.productName}
                      </h3>
                      <p className="font-mono-tabular text-sm text-amber-300">
                        UGX {formatUGX(item.productPrice)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <div className="inline-flex items-center glass-surface rounded-xl p-1">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, -1)}
                        aria-label="Decrease quantity"
                        className="p-1.5 rounded-lg text-emerald-100 hover:bg-white/10 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-mono-tabular px-3 text-sm font-semibold text-white">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, 1)}
                        aria-label="Increase quantity"
                        className="p-1.5 rounded-lg text-emerald-100 hover:bg-white/10 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right min-w-[110px]">
                      <p className="font-mono-tabular text-sm font-semibold text-white">
                        UGX {formatUGX(item.productPrice * item.quantity)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Remove ${item.productName}`}
                      className="p-2 rounded-lg text-red-300/80 hover:text-red-200 hover:bg-red-500/15 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          <div className="pt-4 border-t border-white/10">
            <button
              type="button"
              onClick={() => onNavigate('products')}
              className="inline-flex items-center gap-2 text-sm text-emerald-300 hover:text-emerald-200 font-medium cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Continue Shopping</span>
            </button>
          </div>
        </section>

        {/* Order Summary Sidebar */}
        <aside className="lg:col-span-4 glass-panel rounded-2xl p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-xl font-bold text-white">Order Summary</h2>

          <div className="space-y-3 text-sm border-b border-white/10 pb-4">
            <div className="flex items-center justify-between text-emerald-100/80">
              <span>Subtotal</span>
              <span className="font-mono-tabular font-semibold text-white">
                UGX {formatUGX(subtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between text-emerald-100/80">
              <span>Campus Pickup</span>
              <span className="text-emerald-300">Coordinated with seller</span>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="font-semibold text-white">Total Amount</span>
            <span className="font-mono-tabular text-xl font-bold text-amber-300">
              UGX {formatUGX(subtotal)}
            </span>
          </div>

          <button
            type="button"
            disabled={items.length === 0}
            onClick={() => onNavigate('checkout')}
            className="w-full btn-primary-glass rounded-xl py-3.5 px-5 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Proceed to Checkout</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <p className="text-xs text-emerald-100/60 flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
            <span>Review your order details before completing your purchase.</span>
          </p>
        </aside>
      </div>
    </div>
  );
}
