import React, { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Package,
  ShoppingCart,
  LogOut,
  Lock,
  ArrowRight,
  User,
  Printer,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  deleteProductListing,
  fetchSellerOrders,
  fetchSellerProducts,
  formatTimestamp,
  formatUGX,
  updateOrderFields,
  updateProductStatus,
} from '../firebase/services';
import { ProductVisual } from '../components/ProductVisual';
import { OrderReceiptModal } from '../components/OrderReceiptModal';
import type { AppRoute, Order, Product, ProductStatus } from '../types/marketplace';

interface SellerDashboardPageProps {
  onNavigate: (route: AppRoute, params?: Record<string, string>) => void;
}

export function SellerDashboardPage({ onNavigate }: SellerDashboardPageProps) {
  const { user, profile, authReady, saveProfile, logout } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);

  const [editingProfile, setEditingProfile] = useState(false);
  const [fullName, setFullName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [phone, setPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (profile || user) {
      setFullName(profile?.fullName || user?.displayName || '');
      setStudentId(profile?.studentId || '');
      setPhone(profile?.phone || '');
    }
  }, [profile, user]);

  const loadSellerData = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [myProducts, mySales] = await Promise.all([
        fetchSellerProducts(user.uid),
        fetchSellerOrders(user.uid),
      ]);
      setProducts(myProducts);
      setSales(mySales);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load seller dashboard.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authReady) loadSellerData();
  }, [authReady, loadSellerData]);

  const handleToggleProductStatus = async (product: Product, status: ProductStatus) => {
    await updateProductStatus(product.id, status);
    await loadSellerData();
  };

  const confirmDeleteProduct = async () => {
    if (!deleteTarget) return;
    await deleteProductListing(deleteTarget.id);
    setDeleteTarget(null);
    await loadSellerData();
  };

  const handleOrderStatusChange = async (orderId: string, orderStatus: string) => {
    await updateOrderFields(orderId, { orderStatus });
    await loadSellerData();
  };

  const handlePaymentStatusChange = async (orderId: string, paymentStatus: string) => {
    await updateOrderFields(orderId, { paymentStatus });
    await loadSellerData();
  };

  const handleSaveSellerProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setProfileFeedback({ type: 'error', text: 'Full Name is required.' });
      return;
    }
    setSavingProfile(true);
    setProfileFeedback(null);
    try {
      await saveProfile({
        fullName: fullName.trim(),
        studentId: studentId.trim(),
        phone: phone.trim(),
      });
      setEditingProfile(false);
      setProfileFeedback({ type: 'success', text: 'Seller profile saved.' });
      await loadSellerData();
    } catch (err) {
      let friendly = 'Unable to save seller profile. Please try again.';
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message);
          friendly = parsed?.error || err.message;
        } catch {
          friendly = err.message;
        }
      }
      setProfileFeedback({ type: 'error', text: friendly });
    } finally {
      setSavingProfile(false);
    }
  };

  if (authReady && !user) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <div className="glass-panel rounded-3xl p-8 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-2xl glass-surface flex items-center justify-center text-amber-300">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-white">Seller Login Required</h1>
          <p className="text-sm text-emerald-100/75">
            Sign in to manage your posted products and incoming student orders.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="btn-primary-glass rounded-xl px-6 py-3 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <span>Sign In</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <section className="glass-panel rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
            Seller Workspace
          </p>
          <h1 className="font-display text-3xl font-bold text-white">Seller Dashboard</h1>
          <p className="text-sm text-emerald-100/75">
            {profile?.fullName || user?.displayName || 'Student'} · {user?.email}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('sell-product')}
            className="btn-primary-glass rounded-xl px-4 py-2.5 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Post New Product</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('buyer-dashboard')}
            className="glass-surface rounded-xl px-4 py-2.5 text-sm font-medium text-white cursor-pointer"
          >
            Buyer View
          </button>
          <button
            type="button"
            onClick={async () => {
              await logout();
              onNavigate('login');
            }}
            className="px-4 py-2.5 rounded-xl bg-red-500/15 border border-red-400/30 text-sm font-medium text-red-200 inline-flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </section>

      {error && (
        <div className="glass-panel rounded-xl p-4 text-sm text-red-300 border border-red-400/30">
          {error}
        </div>
      )}

      {/* Seller Profile & Contact */}
      <section className="glass-panel rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <User className="w-5 h-5 text-emerald-300" />
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Seller Profile & Contact
              </h2>
              <p className="text-xs text-emerald-100/60">
                Updates your seller display name and WhatsApp/phone contact on your listings.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingProfile((v) => !v);
              setProfileFeedback(null);
            }}
            className="text-xs font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
          >
            {editingProfile ? 'Cancel' : 'Edit Profile'}
          </button>
        </div>

        {profileFeedback && (
          <p
            className={`text-xs flex items-center gap-1.5 ${
              profileFeedback.type === 'success' ? 'text-emerald-300' : 'text-red-300'
            }`}
          >
            {profileFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{profileFeedback.text}</span>
          </p>
        )}

        {editingProfile ? (
          <form onSubmit={handleSaveSellerProfile} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div className="space-y-1">
              <label className="text-xs text-emerald-100/75">Seller Display Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-emerald-100/75">Student ID / Reg No.</label>
              <input
                type="text"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-emerald-100/75">WhatsApp / Phone Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. +2567XXXXXXXX"
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="sm:col-span-3 flex justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="btn-primary-glass rounded-xl px-5 py-2.5 text-sm font-semibold cursor-pointer"
              >
                {savingProfile ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        ) : (
          <dl className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-sm">
            <div>
              <dt className="text-xs text-emerald-100/60">Seller Name</dt>
              <dd className="font-medium text-white mt-0.5">
                {profile?.fullName || user?.displayName || 'KUJ Student'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-emerald-100/60">Email</dt>
              <dd className="font-medium text-white mt-0.5 truncate">{user?.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-emerald-100/60">Student ID</dt>
              <dd className="font-mono-tabular text-white mt-0.5">
                {profile?.studentId || 'Not set'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-emerald-100/60">Phone / WhatsApp</dt>
              <dd className="font-mono-tabular text-white mt-0.5">
                {profile?.phone || 'Not set'}
              </dd>
            </div>
          </dl>
        )}
      </section>

      {/* My Posted Products */}
      <section className="glass-panel rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <Package className="w-5 h-5 text-emerald-300" />
            <h2 className="font-display text-xl font-bold text-white">
              My Products ({products.length})
            </h2>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="glass-surface rounded-xl h-44 animate-pulse" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <p className="text-sm text-emerald-100/75">
              You have not posted any products yet.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('sell-product')}
              className="btn-primary-glass rounded-xl px-5 py-2.5 text-sm font-semibold cursor-pointer"
            >
              Post Your First Product
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {products.map((product) => (
              <article key={product.id} className="glass-surface rounded-2xl overflow-hidden flex flex-col justify-between">
                <div>
                  <ProductVisual
                    imageUrl={product.imageUrl}
                    name={product.productName}
                    category={product.productCategory}
                    className="w-full h-40"
                  />
                  <div className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-emerald-200/70">
                      <span>{product.productCategory}</span>
                      <span
                        className={
                          product.status === 'available' ? 'text-emerald-300 font-semibold' : 'text-amber-300 font-semibold'
                        }
                      >
                        {product.status}
                      </span>
                    </div>
                    <h3 className="font-display font-semibold text-white truncate">
                      {product.productName}
                    </h3>
                    <p className="font-mono-tabular text-sm font-bold text-amber-300">
                      UGX {formatUGX(product.productPrice)}
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleToggleProductStatus(
                        product,
                        product.status === 'available' ? 'sold' : 'available'
                      )
                    }
                    className="px-3 py-1.5 rounded-lg glass-surface text-xs font-medium text-emerald-200 hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{product.status === 'available' ? 'Mark Sold' : 'Relist'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(product)}
                    className="p-2 rounded-lg text-red-300/80 hover:text-red-200 hover:bg-red-500/15 cursor-pointer"
                    aria-label={`Delete ${product.productName}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* My Sales / Incoming Orders */}
      <section className="glass-panel rounded-2xl p-6 space-y-5">
        <div className="flex items-center gap-2.5 border-b border-white/10 pb-4">
          <ShoppingCart className="w-5 h-5 text-amber-300" />
          <h2 className="font-display text-xl font-bold text-white">
            Customer Orders ({sales.length})
          </h2>
        </div>

        {loading ? (
          <div className="h-32 glass-surface rounded-xl animate-pulse" />
        ) : sales.length === 0 ? (
          <p className="text-sm text-emerald-100/70 py-6 text-center">
            Orders placed for your listings will appear here.
          </p>
        ) : (
          <div className="space-y-4">
            {sales.map((order) => (
              <article key={order.id} className="glass-surface rounded-2xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div>
                    <p className="font-mono-tabular text-sm font-semibold text-white">
                      {order.id}
                    </p>
                    <p className="text-xs text-emerald-100/65">
                      Buyer: {order.buyerName} · {order.buyerPhone} · {formatTimestamp(order.createdAt)}
                    </p>
                  </div>
                  <p className="font-mono-tabular text-base font-bold text-amber-300">
                    UGX {formatUGX(order.totalAmount)}
                  </p>
                </div>

                <div className="text-sm space-y-1">
                  {(order.items || [])
                    .filter((i) => !i.sellerId || i.sellerId === user?.uid)
                    .map((item, idx) => (
                      <div key={idx} className="flex justify-between text-emerald-50">
                        <span>
                          {item.productName} × {item.quantity}
                        </span>
                        <span className="font-mono-tabular">
                          UGX {formatUGX(item.productPrice * item.quantity)}
                        </span>
                      </div>
                    ))}
                  <p className="text-xs text-emerald-100/65 pt-1">
                    Delivery Location: {order.deliveryLocation} · Method: {order.paymentMethod}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-white/10">
                  <label className="text-xs text-emerald-100/75 flex items-center gap-2">
                    <span>Order Status:</span>
                    <select
                      value={order.orderStatus || 'Pending'}
                      onChange={(e) => handleOrderStatusChange(order.id, e.target.value)}
                      className="glass-input rounded-lg px-3 py-1.5 text-xs cursor-pointer"
                    >
                      <option value="Pending">Pending</option>
                      <option value="Confirmed">Confirmed</option>
                      <option value="Processing">Processing</option>
                      <option value="Ready for Collection">Ready for Collection</option>
                      <option value="Completed">Completed</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </label>

                  <label className="text-xs text-emerald-100/75 flex items-center gap-2">
                    <span>Payment:</span>
                    <select
                      value={order.paymentStatus || 'Pending'}
                      onChange={(e) => handlePaymentStatusChange(order.id, e.target.value)}
                      className="glass-input rounded-lg px-3 py-1.5 text-xs cursor-pointer"
                    >
                      <option value="Pending">Pending</option>
                      <option value="Paid">Paid</option>
                      <option value="Failed">Failed</option>
                    </select>
                  </label>

                  <button
                    type="button"
                    onClick={() => setReceiptOrder(order)}
                    className="ml-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg glass-surface glass-surface-hover text-xs font-medium text-white cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Print Order</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full glass-panel rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-xl font-bold text-white">Delete Product Listing?</h3>
            <p className="text-sm text-emerald-100/75">
              Remove <strong className="text-white">{deleteTarget.productName}</strong> from the marketplace permanently?
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="glass-surface rounded-xl px-4 py-2 text-sm text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteProduct}
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-500 cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
      <OrderReceiptModal order={receiptOrder} onClose={() => setReceiptOrder(null)} />
    </div>
  );
}
