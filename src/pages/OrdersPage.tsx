import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Search,
  Printer,
  MessageCircle,
  Flag,
  XCircle,
  Package,
  Clock,
  Truck,
  CheckCircle2,
  Lock,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  fetchBuyerOrders,
  formatTimestamp,
  formatUGX,
  getDateValue,
  reportOrderIssue,
  requestOrderCancellation,
} from '../firebase/services';
import { OrderReceiptModal } from '../components/OrderReceiptModal';
import type { AppRoute, Order } from '../types/marketplace';

interface OrdersPageProps {
  onNavigate: (route: AppRoute) => void;
}

const TIMELINE_STEPS = ['Pending', 'Confirmed', 'Processing', 'Ready', 'Completed'];

function normalizeStatus(status: string | undefined): string {
  return String(status || 'Pending').trim().toLowerCase();
}

function getTrackingIndex(status: string | undefined): number {
  const s = normalizeStatus(status);
  if (s === 'cancelled') return -1;
  if (s === 'pending') return 0;
  if (s === 'confirmed') return 1;
  if (s === 'processing') return 2;
  if (s === 'ready' || s === 'ready for collection' || s === 'ready for delivery') return 3;
  if (s === 'completed' || s === 'delivered') return 4;
  return 0;
}

function getStatusTone(status: string | undefined): string {
  const s = normalizeStatus(status);
  if (s === 'completed' || s === 'delivered') return 'text-emerald-300';
  if (s === 'cancelled') return 'text-red-300';
  if (s === 'ready' || s === 'ready for collection' || s === 'ready for delivery') return 'text-sky-300';
  return 'text-amber-300';
}

export function OrdersPage({ onNavigate }: OrdersPageProps) {
  const { user, authReady } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');

  // In-app modals (no window.open / window.confirm / window.prompt)
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [reportTarget, setReportTarget] = useState<Order | null>(null);
  const [issueText, setIssueText] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  const loadOrders = useCallback(async () => {
    if (!user) {
      setOrders([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const list = await fetchBuyerOrders(user.uid);
      setOrders(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load orders.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authReady) {
      loadOrders();
    }
  }, [authReady, loadOrders]);

  const stats = useMemo(() => {
    const total = orders.length;
    const pending = orders.filter((o) => normalizeStatus(o.orderStatus) === 'pending').length;
    const processing = orders.filter((o) =>
      ['confirmed', 'processing', 'ready', 'ready for collection', 'ready for delivery'].includes(
        normalizeStatus(o.orderStatus)
      )
    ).length;
    const completed = orders.filter((o) =>
      ['completed', 'delivered'].includes(normalizeStatus(o.orderStatus))
    ).length;
    const spending = orders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
    return { total, pending, processing, completed, spending };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return orders.filter((order) => {
      const names = (order.items || []).map((i) => i.productName || '').join(' ').toLowerCase();
      const matchesSearch =
        !query || order.id.toLowerCase().includes(query) || names.includes(query);

      const s = normalizeStatus(order.orderStatus);
      const matchesStatus =
        statusFilter === 'all' ||
        s === statusFilter ||
        (statusFilter === 'ready' && s.startsWith('ready'));

      let matchesDate = true;
      if (dateFilter) {
        const d = getDateValue(order.createdAt);
        if (!d) {
          matchesDate = false;
        } else {
          const iso = [
            d.getFullYear(),
            String(d.getMonth() + 1).padStart(2, '0'),
            String(d.getDate()).padStart(2, '0'),
          ].join('-');
          matchesDate = iso === dateFilter;
        }
      }

      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [orders, searchTerm, statusFilter, dateFilter]);

  const confirmCancelRequest = async () => {
    if (!cancelTarget) return;
    setActionBusy(true);
    try {
      await requestOrderCancellation(cancelTarget.id);
      setCancelTarget(null);
      await loadOrders();
    } finally {
      setActionBusy(false);
    }
  };

  const submitIssueReport = async () => {
    if (!reportTarget || !issueText.trim()) return;
    setActionBusy(true);
    try {
      await reportOrderIssue(reportTarget.id, issueText.trim());
      setReportTarget(null);
      setIssueText('');
      await loadOrders();
    } finally {
      setActionBusy(false);
    }
  };

  if (authReady && !user) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <div className="glass-panel rounded-3xl p-8 sm:p-10 text-center space-y-5">
          <div className="w-12 h-12 mx-auto rounded-2xl glass-surface flex items-center justify-center text-amber-300">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-bold text-white">Sign In Required</h1>
            <p className="text-sm text-emerald-100/75">
              Log in to track your purchases, print receipts, and manage marketplace orders.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="btn-primary-glass rounded-xl px-6 py-3 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <span>Login to Continue</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Header */}
      <section className="glass-panel rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
            KUJ Student Marketplace
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
            Order Management
          </h1>
          <p className="text-sm text-emerald-100/75">
            Track purchases, monitor collection progress, and print official order receipts.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('products')}
          className="btn-primary-glass rounded-xl px-5 py-3 text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Continue Shopping</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </section>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="glass-surface rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-emerald-200/70 text-xs">
            <span>Total Orders</span>
            <Package className="w-4 h-4" />
          </div>
          <p className="font-mono-tabular text-2xl font-bold text-white">{stats.total}</p>
        </div>

        <div className="glass-surface rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-amber-200/75 text-xs">
            <span>Pending</span>
            <Clock className="w-4 h-4" />
          </div>
          <p className="font-mono-tabular text-2xl font-bold text-amber-300">{stats.pending}</p>
        </div>

        <div className="glass-surface rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-sky-200/75 text-xs">
            <span>Processing</span>
            <Truck className="w-4 h-4" />
          </div>
          <p className="font-mono-tabular text-2xl font-bold text-sky-300">{stats.processing}</p>
        </div>

        <div className="glass-surface rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-emerald-200/75 text-xs">
            <span>Completed</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <p className="font-mono-tabular text-2xl font-bold text-emerald-300">{stats.completed}</p>
        </div>

        <div className="col-span-2 lg:col-span-1 glass-panel rounded-2xl p-5 space-y-2">
          <p className="text-xs text-emerald-200/75">Total Spending</p>
          <p className="font-mono-tabular text-xl font-bold text-amber-300">
            UGX {formatUGX(stats.spending)}
          </p>
        </div>
      </section>

      {/* Orders List & Filters */}
      <section className="glass-panel rounded-2xl p-6 space-y-6">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-emerald-300/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search order reference or product name..."
              className="w-full glass-input rounded-xl pl-10 pr-4 py-2.5 text-sm"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter orders by status"
            className="glass-input rounded-xl px-4 py-2.5 text-sm cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="processing">Processing</option>
            <option value="ready">Ready for Collection</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter orders by date"
            className="glass-input rounded-xl px-4 py-2.5 text-sm"
          />
        </div>

        {error ? (
          <p className="text-sm text-red-300 text-center py-8">{error}</p>
        ) : loading ? (
          <div className="space-y-4">
            {[1, 2].map((n) => (
              <div key={n} className="glass-surface rounded-2xl p-6 h-40 animate-pulse" />
            ))}
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="py-12 text-center space-y-4">
            <h3 className="font-display text-lg font-semibold text-white">No orders found</h3>
            <p className="text-sm text-emerald-100/70">
              Your purchases will appear here after you place an order at checkout.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('products')}
              className="btn-primary-glass rounded-xl px-5 py-2.5 text-sm font-semibold cursor-pointer"
            >
              Explore Products
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {filteredOrders.map((order) => {
              const status = order.orderStatus || 'Pending';
              const activeIdx = getTrackingIndex(status);
              const sellerPhone = order.items?.find((i) => i.sellerPhone)?.sellerPhone || '';
              const safePhone = sellerPhone.replace(/\D/g, '');
              const whatsappUrl = safePhone
                ? `https://wa.me/${safePhone}?text=${encodeURIComponent(
                    `Hello, I am following up on order ${order.id} on KUJ Marketplace.`
                  )}`
                : '';

              const canCancel =
                ['pending', 'confirmed'].includes(normalizeStatus(status)) &&
                !order.cancellationRequested;

              return (
                <article key={order.id} className="glass-surface rounded-2xl p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-4">
                    <div>
                      <p className="text-xs text-emerald-200/70">
                        Order Reference · {formatTimestamp(order.createdAt)}
                      </p>
                      <h3 className="font-mono-tabular text-base font-semibold text-white mt-0.5">
                        {order.id}
                      </h3>
                    </div>

                    <div className="text-left sm:text-right">
                      <span className={`text-sm font-semibold ${getStatusTone(status)}`}>
                        {status}
                      </span>
                      <p className="text-xs text-emerald-100/65 mt-0.5">
                        Payment: {order.paymentMethod} ({order.paymentStatus || 'Pending'})
                      </p>
                    </div>
                  </div>

                  {/* Line Items */}
                  <div className="divide-y divide-white/10 text-sm">
                    {(order.items || []).map((item, idx) => (
                      <div key={`${order.id}-${idx}`} className="py-2 flex items-center justify-between gap-3">
                        <span className="text-emerald-50">
                          {item.productName} × {item.quantity}
                        </span>
                        <span className="font-mono-tabular font-semibold text-white">
                          UGX {formatUGX(item.productPrice * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* 5-step Timeline */}
                  {normalizeStatus(status) === 'cancelled' ? (
                    <p className="text-xs text-red-300">This order has been cancelled.</p>
                  ) : (
                    <div className="grid grid-cols-5 gap-2 pt-1">
                      {TIMELINE_STEPS.map((step, idx) => {
                        const reached = idx <= activeIdx;
                        return (
                          <div key={step} className="space-y-1.5">
                            <div
                              className={`h-1.5 rounded-full transition-colors ${
                                reached ? 'bg-emerald-400' : 'bg-white/10'
                              }`}
                            />
                            <p
                              className={`text-[11px] font-medium truncate ${
                                reached ? 'text-emerald-200' : 'text-emerald-100/45'
                              }`}
                            >
                              {step}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-white/10">
                    <div className="space-y-1 text-xs text-emerald-100/75">
                      <p>Delivery: {order.deliveryLocation}</p>
                      {order.cancellationRequested && (
                        <p className="text-amber-300">
                          Cancellation request submitted — awaiting seller review.
                        </p>
                      )}
                      {order.issueReported && (
                        <p className="text-amber-300">
                          Issue reported: {order.issueDescription}
                        </p>
                      )}
                    </div>

                    <div className="text-left sm:text-right">
                      <p className="text-xs text-emerald-100/60">Order Total</p>
                      <p className="font-mono-tabular text-lg font-bold text-amber-300">
                        UGX {formatUGX(order.totalAmount)}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setReceiptOrder(order)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl glass-surface glass-surface-hover text-xs font-medium text-white cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Print Receipt</span>
                    </button>

                    {whatsappUrl && (
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl glass-surface glass-surface-hover text-xs font-medium text-emerald-200"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Contact Seller</span>
                      </a>
                    )}

                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => setCancelTarget(order)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-500/15 border border-red-400/30 text-xs font-medium text-red-200 hover:bg-red-500/25 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Cancel Request</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setIssueText('');
                        setReportTarget(order);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl glass-surface text-xs font-medium text-emerald-100/80 hover:text-white cursor-pointer"
                    >
                      <Flag className="w-3.5 h-3.5 text-amber-300" />
                      <span>Report Problem</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* In-app Printable Receipt Modal */}
      <OrderReceiptModal order={receiptOrder} onClose={() => setReceiptOrder(null)} />

      {/* Cancel Request Confirmation Modal */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full glass-panel rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-xl font-bold text-white">Request Order Cancellation?</h3>
            <p className="text-sm text-emerald-100/75">
              This will notify the seller that you wish to cancel order{' '}
              <span className="font-mono-tabular text-amber-300">{cancelTarget.id}</span>.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="glass-surface rounded-xl px-4 py-2 text-sm text-white cursor-pointer"
              >
                Keep Order
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={confirmCancelRequest}
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-500 cursor-pointer"
              >
                {actionBusy ? 'Submitting...' : 'Submit Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report Problem Modal */}
      {reportTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full glass-panel rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-xl font-bold text-white">Report Order Problem</h3>
            <p className="text-xs text-emerald-100/70">
              Order: <span className="font-mono-tabular">{reportTarget.id}</span>
            </p>
            <textarea
              rows={4}
              value={issueText}
              onChange={(e) => setIssueText(e.target.value)}
              placeholder="Describe the issue with your purchase or delivery..."
              className="w-full glass-input rounded-xl p-3 text-sm"
            />
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="glass-surface rounded-xl px-4 py-2 text-sm text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionBusy || !issueText.trim()}
                onClick={submitIssueReport}
                className="btn-primary-glass rounded-xl px-4 py-2 text-sm font-semibold cursor-pointer"
              >
                {actionBusy ? 'Saving...' : 'Submit Report'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
