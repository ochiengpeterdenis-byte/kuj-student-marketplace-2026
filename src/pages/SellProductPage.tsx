import React, { useEffect, useRef, useState } from 'react';
import { Upload, CheckCircle2, AlertCircle, Lock, ArrowRight, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { createProductListing, uploadProductImage } from '../firebase/services';
import type { AppRoute } from '../types/marketplace';

interface SellProductPageProps {
  onNavigate: (route: AppRoute, params?: Record<string, string>) => void;
}

const MAX_IMAGE_FILE_BYTES = 15 * 1024 * 1024;
const IMAGE_EXTENSION_PATTERN = /\.(jpe?g|png|webp|gif|bmp)$/i;

function formatListingError(err: unknown): string {
  const raw = err instanceof Error ? err.message : 'Unable to post product.';
  try {
    const parsed = JSON.parse(raw) as { error?: string };
    const message = parsed.error || raw;
    if (message.includes('Missing or insufficient permissions')) {
      return 'Permission denied while saving your listing. Please confirm you are signed in and try again.';
    }
    if (message.includes('exceeds the maximum allowed size')) {
      return 'Your selected photo is too large to save. Please try a smaller or cropped photo.';
    }
    if (message.toLowerCase().includes('quota exceeded')) {
      return 'Daily database write quota has been reached. Please try again after quota resets.';
    }
    return message;
  } catch {
    if (raw.includes('Missing or insufficient permissions')) {
      return 'Permission denied while saving your listing. Please confirm you are signed in and try again.';
    }
    return raw;
  }
}

export function SellProductPage({ onNavigate }: SellProductPageProps) {
  const { user, profile, authReady } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [productName, setProductName] = useState('');
  const [productCategory, setProductCategory] = useState('');
  const [productPrice, setProductPrice] = useState('');
  const [sellerPhone, setSellerPhone] = useState('');
  const [productDescription, setProductDescription] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');

  const [submitStage, setSubmitStage] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string; createdId?: string } | null>(null);

  const submitting = submitStage !== null;

  useEffect(() => {
    if (profile?.phone) {
      setSellerPhone((prev) => prev || profile.phone);
    }
  }, [profile]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const clearSelectedImage = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(null);
    setPreviewUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      clearSelectedImage();
      return;
    }

    const looksLikeImage =
      file.type.startsWith('image/') || IMAGE_EXTENSION_PATTERN.test(file.name);

    if (!looksLikeImage) {
      clearSelectedImage();
      setFeedback({
        type: 'error',
        text: 'Please select a JPG, PNG, or WebP image file.',
      });
      return;
    }

    if (file.size > MAX_IMAGE_FILE_BYTES) {
      clearSelectedImage();
      setFeedback({
        type: 'error',
        text: 'Photo exceeds 15 MB. Please choose a smaller photo.',
      });
      return;
    }

    setFeedback(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!user) {
      setFeedback({ type: 'error', text: 'Please sign in before posting a product.' });
      return;
    }

    const numericPrice = Number(productPrice);
    if (
      !productName.trim() ||
      !productCategory ||
      !productDescription.trim() ||
      !sellerPhone.trim() ||
      !Number.isFinite(numericPrice) ||
      numericPrice <= 0
    ) {
      setFeedback({ type: 'error', text: 'Please complete all required fields with a valid UGX price.' });
      return;
    }

    try {
      let imageUrl = '';
      if (imageFile) {
        setSubmitStage('Optimizing photo...');
        imageUrl = await uploadProductImage(imageFile, user.uid);
      }

      setSubmitStage('Publishing listing...');
      const id = await createProductListing({
        productName: productName.trim(),
        productCategory,
        productPrice: numericPrice,
        productDescription: productDescription.trim(),
        sellerPhone: sellerPhone.trim(),
        imageUrl,
        sellerId: user.uid,
        sellerName: profile?.fullName || user.displayName || 'KUJ Student',
        sellerEmail: user.email || '',
      });

      setFeedback({
        type: 'success',
        text: 'Your product is now live on the KUJ Student Marketplace!',
        createdId: id,
      });

      setProductName('');
      setProductCategory('');
      setProductPrice('');
      setProductDescription('');
      clearSelectedImage();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: formatListingError(err),
      });
    } finally {
      setSubmitStage(null);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="glass-panel rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <img
            src="/assets/aistudio/study_d9393ab1.jpg"
            alt="Kampala University student marketplace"
            referrerPolicy="no-referrer"
            className="w-16 h-16 rounded-xl object-cover border border-white/15 shrink-0 hidden sm:block"
          />
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              Student Seller Studio
            </p>
            <h1 className="font-display text-3xl font-bold text-white">
              Sell Your Products
            </h1>
            <p className="text-sm text-emerald-100/75">
              Connect with fellow Kampala University students and list your item in minutes.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('seller-dashboard')}
          className="glass-surface glass-surface-hover rounded-xl px-4 py-2.5 text-sm font-medium text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          My Seller Hub
        </button>
      </div>

      {authReady && !user && (
        <div className="glass-panel rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-amber-400/35">
          <div className="flex items-center gap-3">
            <Lock className="w-5 h-5 text-amber-300 shrink-0" />
            <p className="text-sm text-emerald-50">
              Sign in with your account to create and publish a product listing.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="btn-gold-glass rounded-xl px-5 py-2.5 text-sm whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sign In to Sell
          </button>
        </div>
      )}

      <section className="glass-panel rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="border-b border-white/10 pb-4">
          <h2 className="font-display text-xl font-bold text-white">Product Information</h2>
          <p className="text-sm text-emerald-100/70 mt-1">
            Provide clear details and a photograph to attract buyers across campus.
          </p>
        </div>

        {feedback && (
          <div
            role="status"
            className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl text-sm border ${
              feedback.type === 'success'
                ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                : 'bg-red-500/15 border-red-400/35 text-red-200'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{feedback.text}</span>
            </div>
            {feedback.createdId && (
              <button
                type="button"
                onClick={() => onNavigate('product-details', { id: feedback.createdId! })}
                className="text-xs font-semibold text-amber-300 hover:text-amber-200 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>View Listing</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label htmlFor="sellName" className="block text-xs font-medium text-emerald-100/80">
                Product Name *
              </label>
              <input
                id="sellName"
                type="text"
                required
                maxLength={140}
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="e.g. HP EliteBook Laptop"
                className="w-full glass-input rounded-xl px-4 py-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="sellCategory" className="block text-xs font-medium text-emerald-100/80">
                Product Category *
              </label>
              <select
                id="sellCategory"
                required
                value={productCategory}
                onChange={(e) => setProductCategory(e.target.value)}
                className="w-full glass-input rounded-xl px-4 py-3 text-sm cursor-pointer"
              >
                <option value="">Choose category</option>
                <option value="Books">Books</option>
                <option value="Electronics">Electronics</option>
                <option value="Fashion">Fashion</option>
                <option value="Hostel">Hostel Items</option>
                <option value="Food">Food</option>
                <option value="Furniture">Furniture</option>
                <option value="Others">Others</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="sellPrice" className="block text-xs font-medium text-emerald-100/80">
                Price (UGX) *
              </label>
              <input
                id="sellPrice"
                type="number"
                min={1}
                step="any"
                required
                value={productPrice}
                onChange={(e) => setProductPrice(e.target.value)}
                placeholder="e.g. 45000"
                className="w-full glass-input rounded-xl px-4 py-3 text-sm font-mono-tabular"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="sellPhone" className="block text-xs font-medium text-emerald-100/80">
                Contact Number *
              </label>
              <input
                id="sellPhone"
                type="tel"
                required
                maxLength={30}
                value={sellerPhone}
                onChange={(e) => setSellerPhone(e.target.value)}
                placeholder="e.g. 07XXXXXXXX"
                className="w-full glass-input rounded-xl px-4 py-3 text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="sellDescription" className="block text-xs font-medium text-emerald-100/80">
                Product Description *
              </label>
              <span className="text-[11px] font-mono-tabular text-emerald-100/50">
                {productDescription.length}/2000
              </span>
            </div>
            <textarea
              id="sellDescription"
              rows={4}
              required
              maxLength={2000}
              value={productDescription}
              onChange={(e) => setProductDescription(e.target.value)}
              placeholder="Describe condition, specifications, and preferred campus pickup spot..."
              className="w-full glass-input rounded-xl px-4 py-3 text-sm resize-y"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="sellImage" className="block text-xs font-medium text-emerald-100/80">
                Product Photograph (Optional, Max 15 MB)
              </label>
              {imageFile && (
                <button
                  type="button"
                  onClick={clearSelectedImage}
                  className="text-xs text-red-300 hover:text-red-200 inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Remove photo</span>
                </button>
              )}
            </div>
            <label
              htmlFor="sellImage"
              className="glass-surface glass-surface-hover rounded-2xl p-6 border border-dashed border-white/25 flex flex-col sm:flex-row items-center gap-5 cursor-pointer"
            >
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Product preview"
                  className="w-24 h-24 rounded-xl object-cover border border-white/15 shrink-0"
                />
              ) : (
                <div className="w-14 h-14 rounded-xl bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center text-emerald-300 shrink-0">
                  <Upload className="w-6 h-6" />
                </div>
              )}
              <div className="text-center sm:text-left space-y-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">
                  {imageFile ? imageFile.name : 'Click to upload a clear photograph of your product'}
                </p>
                <p className="text-xs text-emerald-100/60">
                  Supports JPG, PNG, WebP · Automatically compressed for fast campus upload
                </p>
              </div>
              <input
                ref={fileInputRef}
                id="sellImage"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/*"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting || !authReady || !user}
            className="w-full btn-primary-glass rounded-xl py-3.5 px-6 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>{submitStage || 'Post Product'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </section>
    </div>
  );
}

