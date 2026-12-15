import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, User, MapPin, CreditCard, ShoppingCart, CheckCircle2, AlertCircle, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { createOrder, formatUGX } from '../firebase/services';
import type { AppRoute } from '../types/marketplace';

interface CheckoutPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function CheckoutPage({ onNavigate }: CheckoutPageProps) {
  const { user, profile } = useAuth();
  const { items, subtotal, clearCart } = useCart();

  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [deliveryLocation, setDeliveryLocation] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [orderRefId, setOrderRefId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setBuyerName((prev) => prev || profile.fullName || user?.displayName || '');
      setBuyerPhone((prev) => prev || profile.phone || '');
    } else if (user?.displayName) {
      setBuyerName((prev) => prev || user.displayName || '');
    }
  }, [profile, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!user) {
      setError('Please sign in before placing your order.');
      return;
    }
    if (items.length === 0) {
      setError('Your cart is empty. Add products before checking out.');
      return;
    }
    if (!buyerName.trim() || !buyerPhone.trim() || !deliveryLocation.trim() || !paymentMethod) {
      setError('Please complete all required checkout fields.');
      return;
    }
    if (!/^[0-9+\s()-]{7,20}$/.test(buyerPhone.trim())) {
      setError('Please enter a valid phone number.');
      return;
    }

    setSubmitting(true);
    try {
      const id = await createOrder({
        buyerId: user.uid,
        buyerEmail: user.email || '',
        buyerName: buyerName.trim(),
        buyerPhone: buyerPhone.trim(),
        deliveryLocation: deliveryLocation.trim(),
        paymentMethod,
        items: items.map((item) => ({
          productId: item.id,
          productName: item.productName,
          productPrice: item.productPrice,
          quantity: item.quantity,
          imageUrl: item.imageUrl,
          sellerId: item.sellerId,
          sellerName: item.sellerName,
          sellerPhone: item.sellerPhone,
        })),
        totalAmount: subtotal,
      });

      clearCart();
      setOrderRefId(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place your order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (orderRefId) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <div className="glass-panel rounded-3xl p-8 sm:p-10 text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/20 border border-emerald-400/35 flex items-center justify-center text-emerald-300">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
              Order Confirmed
            </p>
            <h1 className="font-display text-3xl font-bold text-white">
              Thank You for Your Order
            </h1>
            <p className="text-sm text-emerald-100/75">
              Your order has been saved to Firestore and the seller can now process it.
            </p>
          </div>
          <div className="glass-surface rounded-xl p-4 inline-block">
            <p className="text-xs text-emerald-100/60">Order Reference</p>
            <p className="font-mono-tabular text-sm font-semibold text-amber-300 mt-0.5">
              {orderRefId}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="btn-primary-glass rounded-xl px-6 py-3 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <span>View My Orders</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('products')}
              className="glass-surface rounded-xl px-6 py-3 text-sm font-medium text-white cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
          KUJ Digital Marketplace
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
          Complete Your Order
        </h1>
        <p className="text-sm text-emerald-100/75">
          Confirm your contact, collection point, and payment details.
        </p>
      </div>

      {!user && (
        <div className="glass-panel rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-amber-400/35">
          <div className="flex items-center gap-3">
            <Lock className="w-5 h-5 text-amber-300 shrink-0" />
            <p className="text-sm text-emerald-50">
              Sign in with your student account to complete checkout and track your order receipt.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="btn-gold-glass rounded-xl px-5 py-2.5 text-sm whitespace-nowrap shrink-0 cursor-pointer"
          >
            Login to Continue
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2.5 p-4 rounded-xl bg-red-500/15 border border-red-400/35 text-red-200 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Customer Details */}
          <section className="glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-3 border-b border-white/10 pb-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center text-emerald-300">
                <User className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display font-semibold text-white">Customer Details</h2>
                <p className="text-xs text-emerald-100/65">Your contact information</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="checkoutBuyerName" className="block text-xs font-medium text-emerald-100/80">
                Full Name *
              </label>
              <input
                id="checkoutBuyerName"
                type="text"
                required
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full glass-input rounded-xl px-4 py-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="checkoutBuyerPhone" className="block text-xs font-medium text-emerald-100/80">
                Phone Number *
              </label>
              <input
                id="checkoutBuyerPhone"
                type="tel"
                required
                value={buyerPhone}
                onChange={(e) => setBuyerPhone(e.target.value)}
                placeholder="07XXXXXXXX"
                className="w-full glass-input rounded-xl px-4 py-3 text-sm"
              />
            </div>
          </section>

          {/* Delivery Details */}
          <section className="glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-3 border-b border-white/10 pb-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center text-emerald-300">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display font-semibold text-white">Delivery Information</h2>
                <p className="text-xs text-emerald-100/65">Campus hostel or pickup point</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="checkoutLocation" className="block text-xs font-medium text-emerald-100/80">
                Delivery / Collection Location *
              </label>
              <input
                id="checkoutLocation"
                type="text"
                required
                value={deliveryLocation}
                onChange={(e) => setDeliveryLocation(e.target.value)}
                placeholder="e.g. Main Library Gate, Jinja Campus Hostel"
                className="w-full glass-input rounded-xl px-4 py-3 text-sm"
              />
            </div>

            <p className="text-xs text-emerald-100/65 leading-relaxed glass-surface rounded-xl p-3">
              Provide a clear campus location so you and the seller can coordinate fast handoff.
            </p>
          </section>

          {/* Payment Method */}
          <section className="glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-3 border-b border-white/10 pb-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center text-emerald-300">
                <CreditCard className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display font-semibold text-white">Payment Method</h2>
                <p className="text-xs text-emerald-100/65">Select how you intend to pay</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="checkoutPayment" className="block text-xs font-medium text-emerald-100/80">
                Select Payment Method *
              </label>
              <select
                id="checkoutPayment"
                required
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full glass-input rounded-xl px-4 py-3 text-sm cursor-pointer"
              >
                <option value="">Choose payment method</option>
                <option value="Cash">Cash on Collection</option>
                <option value="Mobile Money">Mobile Money</option>
              </select>
            </div>

            <p className="text-xs text-emerald-100/65 leading-relaxed glass-surface rounded-xl p-3">
              Payment arrangement and verification are finalized directly upon collection or Mobile Money confirmation.
            </p>
          </section>

          {/* Order Summary */}
          <section className="glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-3 border-b border-white/10 pb-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center text-emerald-300">
                <ShoppingCart className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display font-semibold text-white">Order Summary</h2>
                <p className="text-xs text-emerald-100/65">Selected products</p>
              </div>
            </div>

            {items.length === 0 ? (
              <div className="py-4 text-sm text-emerald-100/70 space-y-2">
                <p>Your cart is currently empty.</p>
                <button
                  type="button"
                  onClick={() => onNavigate('products')}
                  className="text-amber-300 font-semibold hover:text-amber-200 cursor-pointer"
                >
                  Explore Products
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="divide-y divide-white/10 max-h-48 overflow-y-auto pr-1">
                  {items.map((item) => (
                    <div key={item.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                      <div>
                        <p className="font-medium text-white">{item.productName}</p>
                        <p className="text-xs text-emerald-100/60">Qty: {item.quantity}</p>
                      </div>
                      <span className="font-mono-tabular font-semibold text-white">
                        UGX {formatUGX(item.productPrice * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                  <span className="font-semibold text-white">Grand Total</span>
                  <span className="font-mono-tabular text-xl font-bold text-amber-300">
                    UGX {formatUGX(subtotal)}
                  </span>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Action Bar */}
        <div className="glass-panel rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-display font-semibold text-white">Ready to confirm?</h3>
            <p className="text-xs text-emerald-100/70">
              Review your campus collection point and payment option before placing your order.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('cart')}
              className="glass-surface rounded-xl px-5 py-3 text-sm font-medium text-white inline-flex items-center gap-2 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to Cart</span>
            </button>
            <button
              type="submit"
              disabled={submitting || !user || items.length === 0}
              className="btn-primary-glass rounded-xl px-6 py-3 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <span>{submitting ? 'Placing Order...' : 'Place Order'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
