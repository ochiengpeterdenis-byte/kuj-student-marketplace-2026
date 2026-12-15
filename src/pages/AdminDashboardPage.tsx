import { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Users,
  Home,
  LogOut,
  ShieldAlert,
  Trash2,
  RefreshCw,
  ShieldCheck,
  Printer,
} from 'lucide-react';
import { useAuth, ADMIN_EMAILS } from '../context/AuthContext';
import {
  deleteProductListing,
  fetchAdminOverview,
  formatTimestamp,
  formatUGX,
  sendVerificationEmailToCurrentUser,
  updateOrderFields,
  updateProductStatus,
  updateStudentRole,
} from '../firebase/services';
import { OrderReceiptModal } from '../components/OrderReceiptModal';
import type { AppRoute, Order, Product, ProductStatus, UserProfile, UserRole } from '../types/marketplace';

interface AdminDashboardPageProps {
  onNavigate: (route: AppRoute) => void;
}

type AdminSection = 'overview' | 'products' | 'orders' | 'students';

export function AdminDashboardPage({ onNavigate }: AdminDashboardPageProps) {
  const { user, profile, authReady, isAdmin, logout } = useAuth();

  const [activeSection, setActiveSection] = useState<AdminSection>('overview');
  const [students, setStudents] = useState<UserProfile[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [verificationMsg, setVerificationMsg] = useState<string | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);

  const loadData = useCallback(async () => {
    if (!user || !isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminOverview();
      setStudents(data.students);
      setProducts(data.products);
      setOrders(data.orders);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load admin overview. Check your Firestore security rules.'
      );
    } finally {
      setLoading(false);
    }
  }, [user, isAdmin]);

  useEffect(() => {
    if (authReady) loadData();
  }, [authReady, loadData]);

  const handleProductStatus = async (id: string, status: ProductStatus) => {
    await updateProductStatus(id, status);
    await loadData();
  };

  const handleDeleteProduct = async (id: string) => {
    await deleteProductListing(id);
    await loadData();
  };

  const handleOrderStatus = async (id: string, orderStatus: string) => {
    await updateOrderFields(id, { orderStatus });
    await loadData();
  };

  const handleRoleChange = async (uid: string, role: UserRole) => {
    await updateStudentRole(uid, role);
    await loadData();
  };

  if (authReady && (!user || !isAdmin)) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <div className="glass-panel rounded-3xl p-8 sm:p-10 text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center text-amber-300">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-white">
              Administrator Access Only
            </h1>
            <p className="text-sm text-emerald-100/75">
              Please sign in with the authorized administrator account (
              <span className="font-mono-tabular text-amber-300">{ADMIN_EMAILS[0]}</span>) using
              Email/Password or Google Sign-In.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="btn-primary-glass rounded-xl px-6 py-3 text-sm font-semibold cursor-pointer"
            >
              Sign In as Admin
            </button>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="glass-surface rounded-xl px-6 py-3 text-sm text-white cursor-pointer"
            >
              Return Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const totalRevenue = orders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Content */}
        <div className="lg:col-span-9 space-y-6 order-2 lg:order-1">
          {/* Header Banner */}
          <section className="glass-panel rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-300 inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>Welcome, {profile?.fullName || user?.displayName || 'Ochieng Denis'}</span>
              </p>
              <h1 className="font-display text-3xl font-bold text-white">
                Administrator Dashboard
              </h1>
              <p className="text-sm text-emerald-100/75">
                Manage marketplace students, product listings, and platform orders.
              </p>
            </div>

            <button
              type="button"
              onClick={loadData}
              className="glass-surface glass-surface-hover rounded-xl px-4 py-2.5 text-sm font-medium text-white inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh Data</span>
            </button>
          </section>

          {user && !user.emailVerified && profile?.role !== 'admin' && (
            <div className="glass-panel rounded-2xl p-4 border border-amber-400/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-amber-100">
              <span>
                Verify your email address ({user.email}) so Firestore Admin permissions unlock on Email/Password login, then refresh.
              </span>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await sendVerificationEmailToCurrentUser();
                    setVerificationMsg(`Verification email sent to ${user.email}. Click the link in your inbox, then sign out and back in.`);
                  } catch (err) {
                    setVerificationMsg(err instanceof Error ? err.message : 'Unable to send verification email.');
                  }
                }}
                className="btn-gold-glass rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Send Verification Email
              </button>
            </div>
          )}

          {verificationMsg && (
            <div className="glass-panel rounded-2xl p-4 border border-emerald-400/35 text-sm text-emerald-200">
              {verificationMsg}
            </div>
          )}

          {error && (
            <div className="glass-panel rounded-2xl p-4 border border-red-400/35 text-sm text-red-200">
              {error}
            </div>
          )}

          {/* Overview KPIs */}
          <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="glass-surface rounded-2xl p-5 space-y-1.5">
              <p className="text-xs text-emerald-100/65">Total Students</p>
              <p className="font-mono-tabular text-2xl font-bold text-white">
                {loading ? '—' : students.length}
              </p>
              <p className="text-xs text-emerald-300/75">Registered accounts</p>
            </div>

            <div className="glass-surface rounded-2xl p-5 space-y-1.5">
              <p className="text-xs text-emerald-100/65">Total Products</p>
              <p className="font-mono-tabular text-2xl font-bold text-white">
                {loading ? '—' : products.length}
              </p>
              <p className="text-xs text-emerald-300/75">Marketplace listings</p>
            </div>

            <div className="glass-surface rounded-2xl p-5 space-y-1.5">
              <p className="text-xs text-emerald-100/65">Total Orders</p>
              <p className="font-mono-tabular text-2xl font-bold text-white">
                {loading ? '—' : orders.length}
              </p>
              <p className="text-xs text-emerald-300/75">Customer purchases</p>
            </div>

            <div className="glass-panel rounded-2xl p-5 space-y-1.5">
              <p className="text-xs text-emerald-100/65">Order Volume</p>
              <p className="font-mono-tabular text-xl font-bold text-amber-300">
                UGX {loading ? '—' : formatUGX(totalRevenue)}
              </p>
              <p className="text-xs text-emerald-300/75">Gross merchandise</p>
            </div>
          </section>

          {/* Product Management */}
          {(activeSection === 'overview' || activeSection === 'products') && (
            <section className="glass-panel rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">Product Management</h2>
                  <p className="text-xs text-emerald-100/65">
                    Review, relist, hide, or remove marketplace listings.
                  </p>
                </div>
              </div>

              {products.length === 0 ? (
                <p className="text-sm text-emerald-100/65 py-4">No marketplace products found.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-emerald-200/70 border-b border-white/10">
                      <tr>
                        <th className="py-2.5 pr-4">Product</th>
                        <th className="py-2.5 pr-4">Category</th>
                        <th className="py-2.5 pr-4">Seller</th>
                        <th className="py-2.5 pr-4 text-right">Price</th>
                        <th className="py-2.5 pr-4">Status</th>
                        <th className="py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {products.map((p) => (
                        <tr key={p.id} className="hover:bg-white/5">
                          <td className="py-3 pr-4 font-medium text-white">{p.productName}</td>
                          <td className="py-3 pr-4 text-emerald-100/75">{p.productCategory}</td>
                          <td className="py-3 pr-4 text-emerald-100/75">{p.sellerName}</td>
                          <td className="py-3 pr-4 text-right font-mono-tabular text-amber-300">
                            UGX {formatUGX(p.productPrice)}
                          </td>
                          <td className="py-3 pr-4">
                            <select
                              value={p.status}
                              onChange={(e) => handleProductStatus(p.id, e.target.value as ProductStatus)}
                              className="glass-input rounded-lg px-2.5 py-1 text-xs cursor-pointer"
                            >
                              <option value="available">available</option>
                              <option value="sold">sold</option>
                              <option value="hidden">hidden</option>
                            </select>
                          </td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(p.id)}
                              className="p-1.5 rounded-lg text-red-300 hover:bg-red-500/15 cursor-pointer"
                              aria-label={`Delete ${p.productName}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* Order Management */}
          {(activeSection === 'overview' || activeSection === 'orders') && (
            <section className="glass-panel rounded-2xl p-6 space-y-4">
              <div className="border-b border-white/10 pb-3">
                <h2 className="font-display text-xl font-bold text-white">Order Management</h2>
                <p className="text-xs text-emerald-100/65">
                  Monitor student purchases and update order fulfillment status.
                </p>
              </div>

              {orders.length === 0 ? (
                <p className="text-sm text-emerald-100/65 py-4">No orders recorded yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-emerald-200/70 border-b border-white/10">
                      <tr>
                        <th className="py-2.5 pr-4">Reference</th>
                        <th className="py-2.5 pr-4">Buyer</th>
                        <th className="py-2.5 pr-4">Date</th>
                        <th className="py-2.5 pr-4 text-right">Total</th>
                        <th className="py-2.5 pr-4">Status</th>
                        <th className="py-2.5 text-right">Receipt</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {orders.map((o) => (
                        <tr key={o.id} className="hover:bg-white/5">
                          <td className="py-3 pr-4 font-mono-tabular text-xs text-white">
                            {o.id.slice(0, 12)}...
                          </td>
                          <td className="py-3 pr-4">
                            <p className="font-medium text-white">{o.buyerName}</p>
                            <p className="text-xs text-emerald-100/60">{o.buyerPhone}</p>
                          </td>
                          <td className="py-3 pr-4 text-xs text-emerald-100/75">
                            {formatTimestamp(o.createdAt)}
                          </td>
                          <td className="py-3 pr-4 text-right font-mono-tabular text-amber-300">
                            UGX {formatUGX(o.totalAmount)}
                          </td>
                          <td className="py-3 pr-4">
                            <select
                              value={o.orderStatus || 'Pending'}
                              onChange={(e) => handleOrderStatus(o.id, e.target.value)}
                              className="glass-input rounded-lg px-2.5 py-1 text-xs cursor-pointer"
                            >
                              <option value="Pending">Pending</option>
                              <option value="Confirmed">Confirmed</option>
                              <option value="Processing">Processing</option>
                              <option value="Ready for Collection">Ready for Collection</option>
                              <option value="Completed">Completed</option>
                              <option value="Cancelled">Cancelled</option>
                            </select>
                          </td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              onClick={() => setReceiptOrder(o)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg glass-surface text-xs text-emerald-200 hover:text-white cursor-pointer"
                              aria-label={`Print receipt for ${o.id}`}
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>Print</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* Student Management */}
          {(activeSection === 'overview' || activeSection === 'students') && (
            <section className="glass-panel rounded-2xl p-6 space-y-4">
              <div className="border-b border-white/10 pb-3">
                <h2 className="font-display text-xl font-bold text-white">Student Management</h2>
                <p className="text-xs text-emerald-100/65">
                  View registered students and manage account roles.
                </p>
              </div>

              {students.length === 0 ? (
                <p className="text-sm text-emerald-100/65 py-4">No registered users found.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-emerald-200/70 border-b border-white/10">
                      <tr>
                        <th className="py-2.5 pr-4">Name</th>
                        <th className="py-2.5 pr-4">Student ID</th>
                        <th className="py-2.5 pr-4">Email</th>
                        <th className="py-2.5 pr-4">Phone</th>
                        <th className="py-2.5">Role</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {students.map((s) => (
                        <tr key={s.uid} className="hover:bg-white/5">
                          <td className="py-3 pr-4 font-medium text-white">{s.fullName}</td>
                          <td className="py-3 pr-4 font-mono-tabular text-xs text-emerald-100/75">
                            {s.studentId || '—'}
                          </td>
                          <td className="py-3 pr-4 text-emerald-100/75">{s.email}</td>
                          <td className="py-3 pr-4 font-mono-tabular text-xs text-emerald-100/75">
                            {s.phone || '—'}
                          </td>
                          <td className="py-3">
                            <select
                              value={s.role}
                              onChange={(e) => handleRoleChange(s.uid, e.target.value as UserRole)}
                              className="glass-input rounded-lg px-2.5 py-1 text-xs cursor-pointer"
                            >
                              <option value="student">student</option>
                              <option value="admin">admin</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </div>

        {/* Right Control Menu Sidebar */}
        <aside className="lg:col-span-3 glass-panel rounded-2xl p-5 space-y-5 order-1 lg:order-2 lg:sticky lg:top-24">
          <div className="border-b border-white/10 pb-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
              Control Menu
            </p>
            <p className="text-xs text-emerald-100/60 mt-0.5 truncate">{user?.email}</p>
          </div>

          <nav className="space-y-1.5">
            {(
              [
                { id: 'overview', label: 'Overview', icon: LayoutDashboard },
                { id: 'products', label: 'Products', icon: ShoppingBag },
                { id: 'orders', label: 'Orders', icon: Package },
                { id: 'students', label: 'Students', icon: Users },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/35'
                      : 'text-emerald-100/75 hover:bg-white/5 hover:text-white border border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-emerald-100/75 hover:bg-white/5 hover:text-white cursor-pointer"
            >
              <Home className="w-4 h-4 shrink-0" />
              <span>Home Page</span>
            </button>
          </nav>

          <div className="pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={async () => {
                await logout();
                onNavigate('login');
              }}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-500/15 border border-red-400/30 text-sm font-medium text-red-200 hover:bg-red-500/25 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        </aside>
      </div>
      <OrderReceiptModal order={receiptOrder} onClose={() => setReceiptOrder(null)} />
    </div>
  );
}
