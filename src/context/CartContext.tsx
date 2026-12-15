import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { normalizeProduct } from '../firebase/services';
import type { CartItem, Product } from '../types/marketplace';

const CART_KEY = 'kujCart';

interface CartContextValue {
  items: CartItem[];
  totalCount: number;
  subtotal: number;
  verifying: boolean;
  addItem: (product: Product, quantity?: number) => void;
  updateQuantity: (productId: string, delta: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  verifyCartWithFirestore: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);

function readStoredCart(): CartItem[] {
  try {
    const raw = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw.map((item) => ({
      id: String(item.id || ''),
      productName: String(item.productName || 'Unnamed Product'),
      productPrice: Number(item.productPrice || 0),
      productCategory: String(item.productCategory || 'Others'),
      imageUrl: String(item.imageUrl || ''),
      sellerId: String(item.sellerId || ''),
      sellerName: String(item.sellerName || ''),
      sellerPhone: String(item.sellerPhone || ''),
      quantity: Math.max(1, Number(item.quantity || 1)),
    }));
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => readStoredCart());
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch (error) {
      console.error('Unable to persist cart:', error);
    }
  }, [items]);

  const addItem = useCallback((product: Product, quantity = 1) => {
    setItems((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + Math.max(1, quantity) }
            : item
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          productName: product.productName,
          productPrice: Number(product.productPrice || 0),
          productCategory: product.productCategory || 'Others',
          imageUrl: product.imageUrl || '',
          sellerId: product.sellerId || '',
          sellerName: product.sellerName || '',
          sellerPhone: product.sellerPhone || '',
          quantity: Math.max(1, quantity),
        },
      ];
    });
  }, []);

  const updateQuantity = useCallback((productId: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((item) =>
          item.id === productId ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeItem = useCallback((productId: string) => {
    setItems((prev) => prev.filter((item) => item.id !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const verifyCartWithFirestore = useCallback(async () => {
    const current = readStoredCart();
    if (current.length === 0) return;

    setVerifying(true);
    try {
      const verified: CartItem[] = [];
      for (const item of current) {
        if (!item.id) continue;
        try {
          const snap = await getDoc(doc(db, 'products', item.id));
          if (!snap.exists()) continue;
          const product = normalizeProduct(snap.id, snap.data());
          if (product.status !== 'available') continue;
          verified.push({
            ...item,
            productName: product.productName,
            productPrice: product.productPrice,
            productCategory: product.productCategory,
            imageUrl: product.imageUrl,
            sellerId: product.sellerId,
            sellerName: product.sellerName,
            sellerPhone: product.sellerPhone,
          });
        } catch {
          verified.push(item);
        }
      }
      setItems(verified);
    } finally {
      setVerifying(false);
    }
  }, []);

  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.productPrice * item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        totalCount,
        subtotal,
        verifying,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        verifyCartWithFirestore,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used inside CartProvider');
  }
  return ctx;
}
