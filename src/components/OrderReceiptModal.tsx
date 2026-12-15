import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, ExternalLink, Printer, X } from 'lucide-react';
import { formatTimestamp, formatUGX } from '../firebase/services';
import type { Order } from '../types/marketplace';

interface OrderReceiptModalProps {
  order: Order | null;
  onClose: () => void;
}

const OFFICIAL_LOGO_PATH = '/assets/aistudio/ku-logo_3227cbf8.webp';
let cachedLogoDataUrl: string | null = null;
let logoLoadPromise: Promise<string> | null = null;

function loadOfficialLogoDataUrl(): Promise<string> {
  if (cachedLogoDataUrl) return Promise.resolve(cachedLogoDataUrl);
  if (logoLoadPromise) return logoLoadPromise;

  logoLoadPromise = (async () => {
    try {
      const response = await fetch(OFFICIAL_LOGO_PATH, { credentials: 'same-origin' });
      if (!response.ok) throw new Error('Failed to load logo asset');
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);

      try {
        const pngDataUrl = await new Promise<string>((resolve, reject) => {
          const img = new Image();
          img.onload = () => {
            try {
              const canvas = document.createElement('canvas');
              canvas.width = img.naturalWidth || 440;
              canvas.height = img.naturalHeight || 120;
              const ctx = canvas.getContext('2d');
              if (!ctx) {
                reject(new Error('Canvas context unavailable'));
                return;
              }
              ctx.drawImage(img, 0, 0);
              resolve(canvas.toDataURL('image/png'));
            } catch (err) {
              reject(err);
            }
          };
          img.onerror = () => reject(new Error('Logo image decode failed'));
          img.src = objectUrl;
        });
        cachedLogoDataUrl = pngDataUrl;
        return pngDataUrl;
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    } catch {
      try {
        const fallbackRes = await fetch(OFFICIAL_LOGO_PATH);
        const fallbackBlob = await fallbackRes.blob();
        const rawDataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('FileReader failed'));
          reader.readAsDataURL(fallbackBlob);
        });
        if (rawDataUrl) {
          cachedLogoDataUrl = rawDataUrl;
          return rawDataUrl;
        }
      } catch {
        // Fall through to origin URL
      }
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      return `${origin}${OFFICIAL_LOGO_PATH}`;
    }
  })();

  return logoLoadPromise;
}

if (typeof window !== 'undefined') {
  void loadOfficialLogoDataUrl();
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildStandaloneReceiptHtml(order: Order, logoDataUrl: string): string {
  const rows = (order.items || [])
    .map(
      (item) => `
      <tr>
        <td>${escapeHtml(item.productName)}</td>
        <td class="num">${escapeHtml(item.quantity)}</td>
        <td class="num">UGX ${escapeHtml(formatUGX(item.productPrice))}</td>
        <td class="num strong">UGX ${escapeHtml(formatUGX(item.productPrice * item.quantity))}</td>
      </tr>`
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>KUJ Digital Marketplace Receipt - ${escapeHtml(order.id)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; background: #f8fafc; margin: 0; padding: 24px; }
    .sheet { max-width: 760px; margin: 0 auto; background: #fff; border: 1px solid #cbd5e1; border-radius: 12px; padding: 32px; }
    .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 3px solid #065f46; padding-bottom: 16px; margin-bottom: 20px; gap: 16px; }
    .brand { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
    .brand img { display: block; height: 54px; width: auto; max-width: 210px; object-fit: contain; flex-shrink: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .brand h1 { margin: 0; font-size: 21px; color: #064e3b; letter-spacing: 0.4px; }
    .brand p { margin: 4px 0 0; font-size: 12px; color: #047857; font-weight: 600; }
    .badge { font-size: 11px; font-weight: 700; text-transform: uppercase; color: #065f46; border: 1px solid #10b981; padding: 6px 10px; border-radius: 6px; white-space: nowrap; }
    .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 20px; margin-bottom: 20px; font-size: 13px; }
    .label { color: #64748b; font-size: 11px; text-transform: uppercase; margin: 0 0 2px; }
    .val { margin: 0; font-weight: 600; color: #0f172a; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 18px; }
    th { background: #ecfdf5; color: #064e3b; text-align: left; padding: 10px; border: 1px solid #cbd5e1; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    td { padding: 10px; border: 1px solid #cbd5e1; }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
    .strong { font-weight: 700; }
    .total-bar { display: flex; justify-content: space-between; align-items: center; padding: 14px 0; border-top: 2px solid #0f172a; border-bottom: 1px solid #cbd5e1; margin-bottom: 18px; }
    .total-amt { font-size: 18px; font-weight: 800; color: #064e3b; }
    .footer { font-size: 12px; color: #475569; text-align: center; line-height: 1.6; }
    .footer strong { color: #064e3b; }
    .actions { text-align: right; margin-bottom: 16px; }
    .actions button { background: #065f46; color: #fff; border: none; padding: 10px 18px; border-radius: 8px; font-weight: 600; cursor: pointer; }
    @media print { * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; } body { background: #fff; padding: 0; } .sheet { border: none; padding: 0; } .actions { display: none; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="actions"><button onclick="window.print()">Print Order Receipt</button></div>
    <div class="header">
      <div class="brand">
        <img src="${escapeHtml(logoDataUrl)}" alt="Kampala University Logo" />
        <div>
          <h1>KUJ DIGITAL MARKETPLACE</h1>
          <p>Kampala University Jinja Campus · Official Order Receipt</p>
        </div>
      </div>
      <div class="badge">Official Receipt</div>
    </div>
    <div class="grid">
      <div><p class="label">Order Reference</p><p class="val">${escapeHtml(order.id)}</p></div>
      <div><p class="label">Order Date</p><p class="val">${escapeHtml(formatTimestamp(order.createdAt))}</p></div>
      <div><p class="label">Buyer Name</p><p class="val">${escapeHtml(order.buyerName)}</p></div>
      <div><p class="label">Phone Contact</p><p class="val">${escapeHtml(order.buyerPhone)}</p></div>
      <div><p class="label">Delivery Location</p><p class="val">${escapeHtml(order.deliveryLocation)}</p></div>
      <div><p class="label">Payment &amp; Status</p><p class="val">${escapeHtml(order.paymentMethod)} · ${escapeHtml(order.orderStatus || 'Pending')} (${escapeHtml(order.paymentStatus || 'Pending')})</p></div>
    </div>
    <table>
      <thead>
        <tr>
          <th>Product</th>
          <th class="num">Qty</th>
          <th class="num">Unit Price</th>
          <th class="num">Subtotal</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="total-bar">
      <span>Total Amount (UGX)</span>
      <span class="total-amt">UGX ${escapeHtml(formatUGX(order.totalAmount))}</span>
    </div>
    <div class="footer">
      <p><strong>KUJ Digital Marketplace</strong> · Kampala University Jinja Campus</p>
      <p>Email: www.ochiengdenis@gmail.com · Call / WhatsApp: +256749797062</p>
      <p>Keep this receipt for campus collection and verification. Thank you for supporting student commerce.</p>
    </div>
  </div>
  <script>
    window.addEventListener('load', function () {
      setTimeout(function () {
        try {
          window.focus();
          window.print();
        } catch (err) {}
      }, 250);
    });
  </script>
</body>
</html>`;
}

export function OrderReceiptModal({ order, onClose }: OrderReceiptModalProps) {
  const [printNote, setPrintNote] = useState<string | null>(null);
  const [receiptBlobUrl, setReceiptBlobUrl] = useState<string | null>(null);
  const [logoSrc, setLogoSrc] = useState<string>(() => cachedLogoDataUrl || OFFICIAL_LOGO_PATH);
  const printTabLinkRef = useRef<HTMLAnchorElement | null>(null);
  const autoPrintedOrderIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!order) {
      setReceiptBlobUrl(null);
      autoPrintedOrderIdRef.current = null;
      return;
    }

    document.body.classList.add('kuj-receipt-open');
    setPrintNote(null);

    let cancelled = false;
    let createdUrl: string | null = null;

    loadOfficialLogoDataUrl().then((resolvedLogo) => {
      if (cancelled) return;
      setLogoSrc(resolvedLogo);
      const html = buildStandaloneReceiptHtml(order, resolvedLogo);
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      createdUrl = URL.createObjectURL(blob);
      setReceiptBlobUrl(createdUrl);
    });

    return () => {
      cancelled = true;
      document.body.classList.remove('kuj-receipt-open');
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [order]);

  const triggerPrintDialog = useCallback(
    (fromAutoOpen = false) => {
      if (!order) return;
      setPrintNote(null);

      let didOpenDialog = false;
      const onBeforePrint = () => {
        didOpenDialog = true;
      };

      window.addEventListener('beforeprint', onBeforePrint);
      try {
        window.focus();
        window.print();
      } catch {
        didOpenDialog = false;
      } finally {
        window.removeEventListener('beforeprint', onBeforePrint);
      }

      if (didOpenDialog) return;

      let inEmbeddedFrame = false;
      try {
        inEmbeddedFrame = window.self !== window.top;
      } catch {
        inEmbeddedFrame = true;
      }

      if (inEmbeddedFrame && printTabLinkRef.current) {
        printTabLinkRef.current.click();
        setPrintNote(
          fromAutoOpen
            ? 'Embedded preview blocks direct printing — a printable tab was opened for your Print dialog. If blocked, click "Open Print Dialog" below.'
            : 'Opening the receipt in a new tab so your browser Print dialog can appear.'
        );
      } else {
        setPrintNote(
          'Your browser did not open the Print dialog here. Click "Open Print Dialog" or "Download Receipt" below to print.'
        );
      }
    },
    [order]
  );

  useEffect(() => {
    if (!order || !receiptBlobUrl) return;
    if (autoPrintedOrderIdRef.current === order.id) return;
    autoPrintedOrderIdRef.current = order.id;

    const rafId = window.requestAnimationFrame(() => {
      triggerPrintDialog(true);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [order, receiptBlobUrl, triggerPrintDialog]);

  if (!order) return null;

  const handlePrint = () => {
    triggerPrintDialog(false);
  };

  const handleDownloadReceipt = async () => {
    const resolvedLogo = await loadOfficialLogoDataUrl();
    const html = buildStandaloneReceiptHtml(order, resolvedLogo);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `KUJ-Digital-Marketplace-Receipt-${order.id}.html`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return createPortal(
    <div
      id="kuj-printable-receipt-portal"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-start sm:items-center justify-center p-4 overflow-y-auto"
    >
      <div
        id="kuj-printable-receipt"
        className="max-w-2xl w-full bg-white text-slate-900 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6 my-4 sm:my-8"
      >
        {/* Receipt Heading */}
        <header className="flex items-start justify-between gap-4 border-b-2 border-emerald-800 pb-4">
          <div className="flex flex-wrap items-center gap-3.5">
            <img
              src={logoSrc}
              alt="Kampala University Official Logo"
              className="h-12 sm:h-14 w-auto max-w-[210px] object-contain shrink-0 block"
            />
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-emerald-900">
                KUJ DIGITAL MARKETPLACE
              </h2>
              <p className="text-xs font-semibold text-emerald-700">
                Kampala University Jinja Campus · Official Order Receipt
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 print:hidden cursor-pointer"
            aria-label="Close receipt"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* Order Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-xl p-4">
          <div>
            <p className="text-slate-500 uppercase tracking-wide text-[10px]">Order Reference</p>
            <p className="font-mono-tabular font-semibold text-slate-900 mt-0.5">{order.id}</p>
          </div>
          <div>
            <p className="text-slate-500 uppercase tracking-wide text-[10px]">Order Date</p>
            <p className="font-semibold text-slate-900 mt-0.5">{formatTimestamp(order.createdAt)}</p>
          </div>
          <div>
            <p className="text-slate-500 uppercase tracking-wide text-[10px]">Buyer</p>
            <p className="font-semibold text-slate-900 mt-0.5">{order.buyerName}</p>
          </div>
          <div>
            <p className="text-slate-500 uppercase tracking-wide text-[10px]">Phone Contact</p>
            <p className="font-semibold text-slate-900 mt-0.5">{order.buyerPhone}</p>
          </div>
          <div>
            <p className="text-slate-500 uppercase tracking-wide text-[10px]">Delivery Location</p>
            <p className="font-semibold text-slate-900 mt-0.5">{order.deliveryLocation}</p>
          </div>
          <div>
            <p className="text-slate-500 uppercase tracking-wide text-[10px]">Payment & Status</p>
            <p className="font-semibold text-slate-900 mt-0.5">
              {order.paymentMethod} · {order.orderStatus || 'Pending'} ({order.paymentStatus || 'Pending'})
            </p>
          </div>
        </div>

        {/* Itemized Products */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-emerald-50 text-emerald-900 text-left">
                <th className="p-2.5 border border-slate-200">Product</th>
                <th className="p-2.5 border border-slate-200 text-right">Qty</th>
                <th className="p-2.5 border border-slate-200 text-right">Unit Price</th>
                <th className="p-2.5 border border-slate-200 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {(order.items || []).map((item, idx) => (
                <tr key={idx}>
                  <td className="p-2.5 border border-slate-200 text-slate-900">{item.productName}</td>
                  <td className="p-2.5 border border-slate-200 text-right font-mono-tabular">
                    {item.quantity}
                  </td>
                  <td className="p-2.5 border border-slate-200 text-right font-mono-tabular">
                    UGX {formatUGX(item.productPrice)}
                  </td>
                  <td className="p-2.5 border border-slate-200 text-right font-mono-tabular font-semibold">
                    UGX {formatUGX(item.productPrice * item.quantity)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Total Summary */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3 border-y-2 border-emerald-900/20">
          <p className="text-xs font-medium text-slate-600">
            Currency: Ugandan Shillings (UGX)
          </p>
          <p className="font-mono-tabular text-lg font-bold text-emerald-900">
            TOTAL: UGX {formatUGX(order.totalAmount)}
          </p>
        </div>

        {/* Clear Receipt Footer */}
        <footer className="border-t border-slate-200 pt-4 text-center space-y-1 text-xs text-slate-600">
          <p className="font-semibold text-emerald-900">
            KUJ Digital Marketplace · Kampala University Jinja Campus
          </p>
          <p>
            Support: www.ochiengdenis@gmail.com · Call / WhatsApp: +256749797062
          </p>
          <p className="text-[11px] text-slate-500">
            Please retain this official receipt for campus collection, verification, and support.
          </p>
        </footer>

        {printNote && (
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 print:hidden">
            {printNote}
          </p>
        )}

        {/* Modal Actions */}
        <div className="flex flex-wrap justify-end gap-3 pt-1 print:hidden">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 text-sm text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleDownloadReceipt}
            className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 inline-flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download Receipt</span>
          </button>
          {receiptBlobUrl && (
            <a
              ref={printTabLinkRef}
              href={receiptBlobUrl}
              target="_blank"
              rel="noopener"
              className="px-4 py-2 rounded-xl border border-emerald-700 text-emerald-800 text-sm font-semibold hover:bg-emerald-50 inline-flex items-center gap-2 cursor-pointer"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Open Print Dialog</span>
            </a>
          )}
          <button
            type="button"
            onClick={handlePrint}
            className="px-5 py-2 rounded-xl bg-emerald-800 text-white text-sm font-semibold hover:bg-emerald-700 inline-flex items-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Receipt</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
