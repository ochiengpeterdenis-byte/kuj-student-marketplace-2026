import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ShoppingBag, MessageCircle, Minus, Plus, CheckCircle2, Phone, RotateCw } from 'lucide-react';
import { fetchProductById, formatTimestamp, formatUGX } from '../firebase/services';
import { useCart } from '../context/CartContext';
import { ProductVisual } from '../components/ProductVisual';
import type { AppRoute, Product } from '../types/marketplace';

interface ProductDetailsPageProps {
  productId: string;
  onNavigate: (route: AppRoute, params?: Record<string, string>) => void;
}

export function ProductDetailsPage({ productId, onNavigate }: ProductDetailsPageProps) {
  const { addItem } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [spinAngle, setSpinAngle] = useState(0);
  const lastSpinAtRef = useRef(0);
  const prefersReduced = useReducedMotion();

  const triggerSpin = (force = false) => {
    if (prefersReduced) return;
    const now = Date.now();
    if (!force && now - lastSpinAtRef.current < 850) return;
    lastSpinAtRef.current = now;
    setSpinAngle((prev) => prev + 360);
  };

  useEffect(() => {
    let active = true;
    if (!productId) {
      setLoading(false);
      setError('No product selected.');
      return;
    }

    setLoading(true);
    fetchProductById(productId)
      .then((item) => {
        if (!active) return;
        if (!item) setError('This product listing could not be found.');
        setProduct(item);
        if (item && !prefersReduced) {
          setSpinAngle(360);
          lastSpinAtRef.current = Date.now();
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load product.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [productId, prefersReduced]);

  const handleAddToCart = () => {
    if (!product) return;
    addItem(product, quantity);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  const handleBuyNow = () => {
    if (!product) return;
    addItem(product, quantity);
    onNavigate('checkout');
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <div className="glass-panel rounded-3xl p-8 animate-pulse grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="h-80 bg-white/5 rounded-2xl" />
          <div className="space-y-4">
            <div className="h-4 w-24 bg-white/10 rounded" />
            <div className="h-8 w-3/4 bg-white/10 rounded" />
            <div className="h-6 w-1/3 bg-white/10 rounded" />
            <div className="h-24 w-full bg-white/10 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <div className="glass-panel rounded-2xl p-8 text-center space-y-4">
          <h2 className="font-display text-2xl font-bold text-white">Product Unavailable</h2>
          <p className="text-sm text-emerald-100/75">{error || 'Product not found.'}</p>
          <button
            type="button"
            onClick={() => onNavigate('products')}
            className="btn-primary-glass rounded-xl px-5 py-2.5 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Products</span>
          </button>
        </div>
      </div>
    );
  }

  const safePhone = product.sellerPhone.replace(/\D/g, '');
  const whatsappUrl = safePhone
    ? `https://wa.me/${safePhone}?text=${encodeURIComponent(
        `Hello ${product.sellerName}, I am interested in "${product.productName}" on KUJ Marketplace.`
      )}`
    : null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <button
        type="button"
        onClick={() => onNavigate('products')}
        className="inline-flex items-center gap-2 text-sm text-emerald-200 hover:text-white cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Marketplace</span>
      </button>

      <div className="glass-panel rounded-3xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Image Gallery with 360° Spin */}
        <div className="lg:col-span-6 space-y-2.5 perspective-1000">
          <motion.button
            type="button"
            onClick={() => triggerSpin(true)}
            onPointerEnter={(e: React.PointerEvent<HTMLButtonElement>) => {
              if (e.pointerType !== 'touch') triggerSpin(false);
            }}
            animate={prefersReduced ? undefined : { rotateY: spinAngle }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            aria-label={`Rotate ${product.productName} 360 degrees`}
            className="w-full block rounded-2xl overflow-hidden border border-white/15 hover:border-emerald-300/45 shadow-xl preserve-3d cursor-pointer"
          >
            <ProductVisual
              imageUrl={product.imageUrl}
              name={product.productName}
              category={product.productCategory}
              className="w-full h-80 sm:h-[420px]"
            />
          </motion.button>
          <p className="text-xs text-emerald-200/70 flex items-center justify-center gap-1.5">
            <RotateCw className="w-3.5 h-3.5" />
            <span>Point at or click the product to rotate 360°</span>
          </p>
        </div>

        {/* Right Contiguous Purchase Module */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2 border-b border-white/10 pb-5">
            <div className="flex items-center gap-2 text-xs text-emerald-200/75">
              <span>{product.productCategory}</span>
              <span aria-hidden="true">·</span>
              <span>Status: {product.status}</span>
              <span aria-hidden="true">·</span>
              <span>{formatTimestamp(product.createdAt)}</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
              {product.productName}
            </h1>

            <p className="font-mono-tabular text-2xl font-bold text-amber-300 pt-1">
              UGX {formatUGX(product.productPrice)}
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-emerald-200/70">
              Description
            </h2>
            <p className="text-sm sm:text-base text-emerald-50/85 leading-relaxed whitespace-pre-line">
              {product.productDescription || 'No extra description provided by seller.'}
            </p>
          </div>

          {/* Seller Details */}
          <div className="glass-surface rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs text-emerald-200/65">Listed by</p>
              <p className="font-semibold text-white">{product.sellerName}</p>
              {product.sellerPhone && (
                <p className="text-xs text-emerald-100/75 inline-flex items-center gap-1.5 mt-1 font-mono-tabular">
                  <Phone className="w-3.5 h-3.5 text-emerald-300" />
                  <span>{product.sellerPhone}</span>
                </p>
              )}
            </div>

            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl glass-surface glass-surface-hover text-xs font-semibold text-emerald-200 whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Message Seller</span>
              </a>
            )}
          </div>

          {/* Quantity & Actions */}
          <div className="space-y-4 pt-2">
            <div className="flex items-center gap-4">
              <span className="text-sm text-emerald-100/80">Quantity</span>
              <div className="inline-flex items-center glass-surface rounded-xl p-1">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="p-2 rounded-lg text-emerald-100 hover:bg-white/10 cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="font-mono-tabular px-4 text-sm font-semibold text-white">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  aria-label="Increase quantity"
                  className="p-2 rounded-lg text-emerald-100 hover:bg-white/10 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={product.status !== 'available'}
                onClick={handleAddToCart}
                className="btn-primary-glass rounded-xl py-3.5 px-5 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {addedFeedback ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Added to Cart</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    <span>Add to Cart</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={product.status !== 'available'}
                onClick={handleBuyNow}
                className="btn-gold-glass rounded-xl py-3.5 px-5 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Proceed to Checkout</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
