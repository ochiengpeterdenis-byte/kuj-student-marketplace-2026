import React, { useEffect, useState } from 'react';
import {
  ShoppingBag,
  Package,
  Store,
  LogOut,
  ArrowRight,
  User,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Lock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { fetchBuyerOrders, formatUGX } from '../firebase/services';
import type { AppRoute } from '../types/marketplace';

interface BuyerDashboardPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function BuyerDashboardPage({ onNavigate }: BuyerDashboardPageProps) {
  const { user, profile, authReady, isAdmin, saveProfile, logout } = useAuth();
  const { totalCount, subtotal } = useCart();

  const [ordersCount, setOrdersCount] = useState(0);
  const [totalSpent, setTotalSpent] = useState(0);

  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName || user?.displayName || '');
      setStudentId(profile.studentId || '');
      setPhone(profile.phone || '');
    }
  }, [profile, user]);

  useEffect(() => {
    if (!user) return;
    fetchBuyerOrders(user.uid)
      .then((orders) => {
        setOrdersCount(orders.length);
        setTotalSpent(orders.reduce((s, o) => s + Number(o.totalAmount || 0), 0));
      })
      .catch(() => {});
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setStatusFeedback({ type: 'error', text: 'Full Name is required.' });
      return;
    }
    setSaving(true);
    setStatusFeedback(null);
    try {
      await saveProfile({
        fullName: fullName.trim(),
        studentId: studentId.trim(),
        phone: phone.trim(),
      });
      setEditing(false);
      setStatusFeedback({ type: 'success', text: 'Profile updated successfully.' });
    } catch (err) {
      let friendly = 'Unable to save profile. Please try again.';
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message);
          friendly = parsed?.error || err.message;
        } catch {
          friendly = err.message;
        }
      }
      setStatusFeedback({ type: 'error', text: friendly });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    onNavigate('login');
  };

  if (authReady && !user) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <div className="glass-panel rounded-3xl p-8 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-2xl glass-surface flex items-center justify-center text-amber-300">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-white">Student Login Required</h1>
          <p className="text-sm text-emerald-100/75">
            Sign in with your Kampala University account to open your buyer dashboard.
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
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Welcome Banner */}
      <section className="glass-panel rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
            Student Account
          </p>
          <h1 className="font-display text-3xl font-bold text-white">
            Buyer Dashboard
          </h1>
          <p className="text-sm text-emerald-100/75">
            Welcome back, {profile?.fullName || user?.displayName || 'Student'}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('admin-dashboard')}
              className="btn-gold-glass rounded-xl px-4 py-2.5 text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Admin Console</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('seller-dashboard')}
            className="glass-surface glass-surface-hover rounded-xl px-4 py-2.5 text-sm font-medium text-white inline-flex items-center gap-2 cursor-pointer"
          >
            <Store className="w-4 h-4 text-emerald-300" />
            <span>Seller Hub</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="px-4 py-2.5 rounded-xl bg-red-500/15 border border-red-400/30 text-sm font-medium text-red-200 hover:bg-red-500/25 inline-flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </section>

      {/* Account Details + Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 glass-panel rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2.5">
              <User className="w-5 h-5 text-emerald-300" />
              <h2 className="font-display text-lg font-semibold text-white">My Account</h2>
            </div>
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className="text-xs font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
            >
              {editing ? 'Cancel' : 'Edit Profile'}
            </button>
          </div>

          {statusFeedback && (
            <p
              className={`text-xs flex items-center gap-1.5 ${
                statusFeedback.type === 'success' ? 'text-emerald-300' : 'text-red-300'
              }`}
            >
              {statusFeedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{statusFeedback.text}</span>
            </p>
          )}

          {editing ? (
            <form onSubmit={handleSaveProfile} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs text-emerald-100/75">Full Name</label>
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
                <label className="text-xs text-emerald-100/75">Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="btn-primary-glass rounded-xl px-5 py-2.5 text-sm font-semibold cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          ) : (
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs text-emerald-100/60">Full Name</dt>
                <dd className="font-medium text-white mt-0.5">
                  {profile?.fullName || user?.displayName || 'Student'}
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
                <dt className="text-xs text-emerald-100/60">Phone</dt>
                <dd className="font-mono-tabular text-white mt-0.5">
                  {profile?.phone || 'Not set'}
                </dd>
              </div>
            </dl>
          )}
        </section>

        {/* Action Cards */}
        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => onNavigate('products')}
            className="glass-panel glass-surface-hover rounded-2xl p-6 text-left flex flex-col justify-between gap-4 cursor-pointer"
          >
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center text-emerald-300">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-white">Browse Products</h3>
              <p className="text-xs text-emerald-100/70">
                Discover books, electronics, and hostel items from fellow students.
              </p>
            </div>
            <span className="text-xs font-semibold text-emerald-300 inline-flex items-center gap-1">
              <span>Explore Marketplace</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('orders')}
            className="glass-panel glass-surface-hover rounded-2xl p-6 text-left flex flex-col justify-between gap-4 cursor-pointer"
          >
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center text-emerald-300">
                <Package className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-white">My Orders ({ordersCount})</h3>
              <p className="text-xs text-emerald-100/70">
                Total spent: <span className="font-mono-tabular text-amber-300">UGX {formatUGX(totalSpent)}</span>
              </p>
            </div>
            <span className="text-xs font-semibold text-emerald-300 inline-flex items-center gap-1">
              <span>View Orders</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('cart')}
            className="glass-panel glass-surface-hover rounded-2xl p-6 text-left flex flex-col justify-between gap-4 cursor-pointer sm:col-span-2"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-semibold text-white">
                  Shopping Cart ({totalCount} items)
                </h3>
                <p className="text-xs text-emerald-100/70 mt-1">
                  Current cart subtotal: <span className="font-mono-tabular text-amber-300">UGX {formatUGX(subtotal)}</span>
                </p>
              </div>
              <span className="btn-primary-glass rounded-xl px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5">
                <span>Open Cart</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
