import React, { useEffect, useState } from 'react';
import { Upload, CheckCircle2, AlertCircle, Lock, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { createProductListing, uploadProductImage } from '../firebase/services';
import type { AppRoute } from '../types/marketplace';

interface SellProductPageProps {
  onNavigate: (route: AppRoute, params?: Record<string, string>) => void;
}

export function SellProductPage({ onNavigate }: SellProductPageProps) {
  const { user, profile } = useAuth();

  const [productName, setProductName] = useState('');
  const [productCategory, setProductCategory] = useState('');
  const [productPrice, setProductPrice] = useState('');
  const [sellerPhone, setSellerPhone] = useState('');
  const [productDescription, setProductDescription] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string; createdId?: string } | null>(null);

  useEffect(() => {
    if (profile?.phone) {
      setSellerPhone((prev) => prev || profile.phone);
    }
  }, [profile]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setImageFile(null);
      setPreviewUrl('');
      return;
    }

    if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
      setFeedback({
        type: 'error',
        text: 'Please select a valid image file not exceeding 5 MB.',
      });
      return;
    }

    setFeedback(null);
    setImageFile(file);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!user) {
      setFeedback({ type: 'error', text: 'Please sign in before posting a product.' });
      return;
    }

    const numericPrice = Number(productPrice);
    if (!productName.trim() || !productCategory || !productDescription.trim() || !sellerPhone.trim() || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      setFeedback({ type: 'error', text: 'Please complete all required fields with a valid UGX price.' });
      return;
    }

    setSubmitting(true);
    try {
      let imageUrl = '';
      if (imageFile) {
        imageUrl = await uploadProductImage(imageFile, user.uid);
      }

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
      setImageFile(null);
      setPreviewUrl('');
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to post product.',
      });
    } finally {
      setSubmitting(false);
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

      {!user && (
        <div className="glass-panel rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-amber-400/35">
          <div className="flex items-center gap-3">
            <Lock className="w-5 h-5 text-amber-300 shrink-0" />
            <p className="text-sm text-emerald-50">
              You must be logged in to publish a product listing to Firebase.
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
                value={sellerPhone}
                onChange={(e) => setSellerPhone(e.target.value)}
                placeholder="e.g. 07XXXXXXXX"
                className="w-full glass-input rounded-xl px-4 py-3 text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="sellDescription" className="block text-xs font-medium text-emerald-100/80">
              Product Description *
            </label>
            <textarea
              id="sellDescription"
              rows={4}
              required
              value={productDescription}
              onChange={(e) => setProductDescription(e.target.value)}
              placeholder="Describe condition, specifications, and preferred campus pickup spot..."
              className="w-full glass-input rounded-xl px-4 py-3 text-sm resize-y"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="sellImage" className="block text-xs font-medium text-emerald-100/80">
              Product Photograph (Max 5 MB)
            </label>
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
              <div className="text-center sm:text-left space-y-1">
                <p className="text-sm font-medium text-white">
                  {imageFile ? imageFile.name : 'Click to upload a clear photograph of your product'}
                </p>
                <p className="text-xs text-emerald-100/60">
                  Supports JPG, PNG, WebP · Automatically optimized for instant campus browsing
                </p>
              </div>
              <input
                id="sellImage"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting || !user}
            className="w-full btn-primary-glass rounded-xl py-3.5 px-6 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>{submitting ? 'Publishing Product...' : 'Post Product'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </section>
    </div>
  );
}
