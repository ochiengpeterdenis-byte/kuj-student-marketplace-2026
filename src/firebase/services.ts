import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  serverTimestamp,
  type DocumentData,
} from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { auth, db, storage, googleProvider, handleFirestoreError, OperationType } from './config';
import type { Order, OrderItem, Product, ProductStatus, UserProfile, UserRole } from '../types/marketplace';

// Normalize product document fields across both legacy and canonical schemas
export function normalizeProduct(id: string, data: DocumentData): Product {
  return {
    id,
    productName: String(data.productName || 'Unnamed Product'),
    productCategory: normalizeCategoryLabel(String(data.productCategory || data.category || 'Others')),
    productPrice: Number(data.productPrice ?? data.price ?? 0),
    productDescription: String(data.productDescription || data.description || ''),
    imageUrl: String(data.imageUrl || ''),
    sellerId: String(data.sellerId || ''),
    sellerName: String(data.sellerName || data.sellerEmail || 'KUJ Student'),
    sellerEmail: String(data.sellerEmail || ''),
    sellerPhone: String(data.sellerPhone || ''),
    status: (data.status as ProductStatus) || 'available',
    createdAt: data.createdAt,
  };
}

function normalizeCategoryLabel(raw: string): string {
  const lower = raw.trim().toLowerCase();
  if (lower === 'books') return 'Books';
  if (lower === 'electronics') return 'Electronics';
  if (lower === 'fashion' || lower === 'clothing') return 'Fashion';
  if (lower === 'hostel' || lower === 'hostel items') return 'Hostel';
  if (lower === 'food') return 'Food';
  if (lower === 'furniture') return 'Furniture';
  if (lower === 'other' || lower === 'others' || !lower) return 'Others';
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function getDateValue(raw: unknown): Date | null {
  if (!raw) return null;
  if (typeof raw === 'object' && raw !== null && 'toDate' in raw && typeof (raw as { toDate: () => Date }).toDate === 'function') {
    return (raw as { toDate: () => Date }).toDate();
  }
  if (raw instanceof Date) return raw;
  if (typeof raw === 'number' || typeof raw === 'string') {
    const parsed = new Date(raw);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

export function formatUGX(amount: number): string {
  return Number(amount || 0).toLocaleString('en-UG');
}

export function formatTimestamp(raw: unknown): string {
  const date = getDateValue(raw);
  if (!date) return 'Date pending';
  return date.toLocaleString('en-UG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/* =========================================
   AUTHENTICATION & USER PROFILES
========================================= */

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: snap.id,
      fullName: String(data.fullName || ''),
      studentId: String(data.studentId || ''),
      email: String(data.email || ''),
      phone: String(data.phone || ''),
      role: (data.role as UserRole) || 'student',
      createdAt: data.createdAt,
    };
  } catch (error) {
    console.warn('Could not fetch user profile from Firestore:', error);
    return null;
  }
}

const PRIMARY_ADMIN_EMAIL = 'www.ochiengdenis@gmail.com';

export async function registerStudent(params: {
  fullName: string;
  studentId: string;
  email: string;
  phone: string;
  password: string;
}): Promise<User> {
  const { fullName, studentId, email, phone, password } = params;
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  const user = userCredential.user;

  await updateProfile(user, { displayName: fullName });

  const assignedRole: UserRole =
    user.emailVerified && email.trim().toLowerCase() === PRIMARY_ADMIN_EMAIL
      ? 'admin'
      : 'student';

  try {
    await setDoc(doc(db, 'users', user.uid), {
      fullName: fullName.trim() || 'KUJ Student',
      studentId: studentId.trim(),
      email: email.trim(),
      phone: phone.trim(),
      role: assignedRole,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }

  try {
    await sendEmailVerification(user);
  } catch {
    // Non-blocking verification email
  }

  return user;
}

export async function loginStudent(email: string, password: string): Promise<User> {
  const userCredential = await signInWithEmailAndPassword(auth, email, password);
  if (email.trim().toLowerCase() === PRIMARY_ADMIN_EMAIL) {
    try {
      await setDoc(
        doc(db, 'users', userCredential.user.uid),
        {
          email: userCredential.user.email || email,
          fullName: userCredential.user.displayName || 'Ochieng Denis',
          role: 'admin',
        },
        { merge: true }
      );
    } catch {
      // Non-blocking sync if rules restrict client role write
    }
  }
  return userCredential.user;
}

export async function loginWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  const user = result.user;
  const isPrimaryAdmin = (user.email || '').trim().toLowerCase() === PRIMARY_ADMIN_EMAIL;

  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        fullName: user.displayName || (isPrimaryAdmin ? 'Ochieng Denis' : 'KUJ Student'),
        studentId: '',
        email: user.email || '',
        phone: user.phoneNumber || '',
        role: user.emailVerified && isPrimaryAdmin ? 'admin' : 'student',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (user.emailVerified && isPrimaryAdmin && snap.data()?.role !== 'admin') {
      await updateDoc(userRef, { role: 'admin', updatedAt: serverTimestamp() });
    }
  } catch (error) {
    console.warn('Google profile sync note:', error);
  }

  return user;
}

export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email);
}

export async function sendVerificationEmailToCurrentUser(): Promise<void> {
  if (!auth.currentUser) {
    throw new Error('Please sign in first.');
  }
  await sendEmailVerification(auth.currentUser);
}

export async function updateStudentProfile(
  uid: string,
  updates: { fullName: string; studentId: string; phone: string }
): Promise<void> {
  const cleanName = updates.fullName.trim() || auth.currentUser?.displayName || 'KUJ Student';
  const cleanStudentId = updates.studentId.trim();
  const cleanPhone = updates.phone.trim();

  if (auth.currentUser && cleanName) {
    try {
      await updateProfile(auth.currentUser, { displayName: cleanName });
    } catch {
      // Non-blocking Auth displayName update
    }
  }

  const authEmail = (auth.currentUser?.email || '').trim();
  const isPrimaryAdmin =
    Boolean(auth.currentUser?.emailVerified) &&
    authEmail.toLowerCase() === PRIMARY_ADMIN_EMAIL;
  const userRef = doc(db, 'users', uid);

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const existingData = snap.data();
      const existingEmail = String(existingData?.email || '').trim();
      const resolvedEmail = authEmail || existingEmail || 'student@kuj.ac.ug';
      const resolvedRole = (existingData?.role as UserRole) || (isPrimaryAdmin ? 'admin' : 'student');

      await updateDoc(userRef, {
        fullName: cleanName,
        studentId: cleanStudentId,
        phone: cleanPhone,
        email: resolvedEmail,
        role: resolvedRole,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(userRef, {
        fullName: cleanName,
        studentId: cleanStudentId,
        phone: cleanPhone,
        email: authEmail || 'student@kuj.ac.ug',
        role: isPrimaryAdmin ? 'admin' : 'student',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }

  // Non-blocking sync of seller display name & phone to the seller's active listings
  try {
    const sellerProductsSnap = await getDocs(
      query(collection(db, 'products'), where('sellerId', '==', uid), limit(50))
    );
    if (!sellerProductsSnap.empty) {
      await Promise.allSettled(
        sellerProductsSnap.docs.map((productDoc) =>
          updateDoc(doc(db, 'products', productDoc.id), {
            sellerName: cleanName,
            sellerPhone: cleanPhone,
          })
        )
      );
    }
  } catch {
    // Non-blocking listing metadata sync
  }
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}


/* =========================================
   IMAGE UPLOAD (FIREBASE STORAGE + COMPRESSED FALLBACK)
========================================= */

let storageUnavailable = false;
const MAX_INLINE_IMAGE_CHARS = 350_000;

async function loadImageElement(file: File): Promise<{ img: HTMLImageElement; cleanup: () => void }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      const timer = window.setTimeout(() => reject(new Error('Image decoding timed out.')), 8000);
      el.onload = () => {
        window.clearTimeout(timer);
        resolve(el);
      };
      el.onerror = () => {
        window.clearTimeout(timer);
        reject(new Error('Could not decode this image file. Please try a JPG or PNG photo.'));
      };
      el.src = objectUrl;
    });
    return { img, cleanup: () => URL.revokeObjectURL(objectUrl) };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

async function compressImageToDataUrl(file: File): Promise<string> {
  const { img, cleanup } = await loadImageElement(file);
  try {
    const attempts: Array<{ maxDim: number; quality: number }> = [
      { maxDim: 800, quality: 0.78 },
      { maxDim: 680, quality: 0.68 },
      { maxDim: 560, quality: 0.6 },
      { maxDim: 440, quality: 0.5 },
    ];

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser image processing is unavailable.');
    }

    let lastDataUrl = '';
    for (const { maxDim, quality } of attempts) {
      let width = img.naturalWidth || img.width || maxDim;
      let height = img.naturalHeight || img.height || maxDim;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.max(1, Math.round((height * maxDim) / width));
          width = maxDim;
        } else {
          width = Math.max(1, Math.round((width * maxDim) / height));
          height = maxDim;
        }
      }
      canvas.width = width;
      canvas.height = height;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      lastDataUrl = canvas.toDataURL('image/jpeg', quality);
      if (lastDataUrl.length <= MAX_INLINE_IMAGE_CHARS) {
        return lastDataUrl;
      }
    }

    if (lastDataUrl && lastDataUrl.length <= 490_000) {
      return lastDataUrl;
    }
    throw new Error('Image is still too large after compression. Please choose a smaller photo.');
  } finally {
    cleanup();
  }
}

export async function uploadProductImage(file: File, userId: string): Promise<string> {
  if (!storageUnavailable) {
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60) || 'product.jpg';
      const storageRef = ref(storage, `products/${userId}/${Date.now()}_${safeName}`);
      const task = uploadBytesResumable(storageRef, file, {
        contentType: file.type || 'image/jpeg',
      });

      const downloadUrl = await new Promise<string>((resolve, reject) => {
        let settled = false;
        const timer = window.setTimeout(() => {
          if (!settled) {
            settled = true;
            try {
              task.cancel();
            } catch {
              // ignore cancel error
            }
            reject(new Error('Storage upload timeout'));
          }
        }, 3000);

        task.on(
          'state_changed',
          null,
          (error) => {
            if (!settled) {
              settled = true;
              window.clearTimeout(timer);
              reject(error);
            }
          },
          async () => {
            if (settled) return;
            settled = true;
            window.clearTimeout(timer);
            try {
              resolve(await getDownloadURL(storageRef));
            } catch (err) {
              reject(err);
            }
          }
        );
      });

      return downloadUrl;
    } catch (storageError) {
      storageUnavailable = true;
      console.warn('Firebase Storage unavailable; saving compressed image directly to Firestore:', storageError);
    }
  }

  return await compressImageToDataUrl(file);
}


/* =========================================
   PRODUCTS
========================================= */

export async function fetchAvailableProducts(): Promise<Product[]> {
  try {
    const q = query(collection(db, 'products'), where('status', '==', 'available'), limit(100));
    const snapshot = await getDocs(q);
    const products = snapshot.docs.map((d) => normalizeProduct(d.id, d.data()));
    products.sort((a, b) => (getDateValue(b.createdAt)?.getTime() || 0) - (getDateValue(a.createdAt)?.getTime() || 0));
    return products;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }
}

export async function fetchProductById(productId: string): Promise<Product | null> {
  try {
    const snap = await getDoc(doc(db, 'products', productId));
    if (!snap.exists()) return null;
    return normalizeProduct(snap.id, snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `products/${productId}`);
  }
}

export async function fetchSellerProducts(sellerId: string): Promise<Product[]> {
  try {
    const q = query(collection(db, 'products'), where('sellerId', '==', sellerId), limit(100));
    const snapshot = await getDocs(q);
    const products = snapshot.docs.map((d) => normalizeProduct(d.id, d.data()));
    products.sort((a, b) => (getDateValue(b.createdAt)?.getTime() || 0) - (getDateValue(a.createdAt)?.getTime() || 0));
    return products;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }
}

export async function createProductListing(params: {
  productName: string;
  productCategory: string;
  productPrice: number;
  productDescription: string;
  sellerPhone: string;
  imageUrl: string;
  sellerId: string;
  sellerName: string;
  sellerEmail: string;
}): Promise<string> {
  const cleanName = params.productName.trim().slice(0, 140);
  const cleanCategory = (params.productCategory.trim() || 'Others').slice(0, 60);
  const cleanPrice = Number(params.productPrice);
  const cleanDescription = params.productDescription.trim().slice(0, 2000);
  const cleanPhone = params.sellerPhone.trim().slice(0, 30);
  const cleanSellerName = (params.sellerName.trim() || 'KUJ Student').slice(0, 120);
  const cleanSellerEmail = params.sellerEmail.trim().slice(0, 160);
  const cleanSellerId = params.sellerId.trim().slice(0, 128);
  const cleanImageUrl = params.imageUrl && params.imageUrl.length <= 500_000 ? params.imageUrl : '';

  if (!cleanName) {
    throw new Error('Product name is required.');
  }
  if (!Number.isFinite(cleanPrice) || cleanPrice <= 0) {
    throw new Error('Please enter a valid UGX price greater than 0.');
  }
  if (!cleanSellerId) {
    throw new Error('Please sign in before posting a product.');
  }

  try {
    const docRef = await addDoc(collection(db, 'products'), {
      productName: cleanName,
      productCategory: cleanCategory,
      category: cleanCategory,
      productPrice: cleanPrice,
      price: cleanPrice,
      productDescription: cleanDescription,
      description: cleanDescription,
      sellerPhone: cleanPhone,
      imageUrl: cleanImageUrl,
      sellerId: cleanSellerId,
      sellerName: cleanSellerName,
      sellerEmail: cleanSellerEmail,
      status: 'available',
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'products');
  }
}

export async function updateProductStatus(productId: string, status: ProductStatus): Promise<void> {
  try {
    await updateDoc(doc(db, 'products', productId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `products/${productId}`);
  }
}

export async function deleteProductListing(productId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
  }
}

/* =========================================
   ORDERS
========================================= */

export async function createOrder(params: {
  buyerId: string;
  buyerEmail: string;
  buyerName: string;
  buyerPhone: string;
  deliveryLocation: string;
  paymentMethod: string;
  items: OrderItem[];
  totalAmount: number;
}): Promise<string> {
  try {
    const sellerIds = Array.from(new Set(params.items.map((item) => item.sellerId).filter(Boolean)));
    const orderRef = await addDoc(collection(db, 'orders'), {
      buyerId: params.buyerId,
      buyerEmail: params.buyerEmail,
      buyerName: params.buyerName,
      buyerPhone: params.buyerPhone,
      deliveryLocation: params.deliveryLocation,
      paymentMethod: params.paymentMethod,
      items: params.items,
      sellerIds,
      totalAmount: params.totalAmount,
      currency: 'UGX',
      orderStatus: 'Pending',
      paymentStatus: 'Pending',
      cancellationRequested: false,
      createdAt: serverTimestamp(),
    });
    return orderRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'orders');
  }
}

export async function fetchBuyerOrders(buyerId: string): Promise<Order[]> {
  try {
    const q = query(collection(db, 'orders'), where('buyerId', '==', buyerId), limit(100));
    const snapshot = await getDocs(q);
    const orders = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Order));
    orders.sort((a, b) => (getDateValue(b.createdAt)?.getTime() || 0) - (getDateValue(a.createdAt)?.getTime() || 0));
    return orders;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function fetchSellerOrders(sellerId: string): Promise<Order[]> {
  try {
    const q = query(collection(db, 'orders'), where('sellerIds', 'array-contains', sellerId), limit(100));
    const snapshot = await getDocs(q);
    const orders = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Order));
    orders.sort((a, b) => (getDateValue(b.createdAt)?.getTime() || 0) - (getDateValue(a.createdAt)?.getTime() || 0));
    return orders;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function updateOrderFields(
  orderId: string,
  fields: Partial<Pick<Order, 'orderStatus' | 'paymentStatus' | 'cancellationRequested'>>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'orders', orderId), fields);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function requestOrderCancellation(orderId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      cancellationRequested: true,
      cancellationRequestedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function reportOrderIssue(orderId: string, description: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      issueReported: true,
      issueDescription: description.trim(),
      issueReportedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

/* =========================================
   ADMINISTRATION
========================================= */

export async function fetchAdminOverview(): Promise<{
  students: UserProfile[];
  products: Product[];
  orders: Order[];
}> {
  const [usersSnap, productsSnap, ordersSnap] = await Promise.all([
    getDocs(query(collection(db, 'users'), limit(150))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, 'users')
    ),
    getDocs(query(collection(db, 'products'), limit(150))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, 'products')
    ),
    getDocs(query(collection(db, 'orders'), limit(150))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, 'orders')
    ),
  ]);

  const students: UserProfile[] = usersSnap.docs.map((d) => {
    const data = d.data();
    return {
      uid: d.id,
      fullName: String(data.fullName || 'Student'),
      studentId: String(data.studentId || ''),
      email: String(data.email || ''),
      phone: String(data.phone || ''),
      role: (data.role as UserRole) || 'student',
      createdAt: data.createdAt,
    };
  });

  const products = productsSnap.docs.map((d) => normalizeProduct(d.id, d.data()));
  products.sort((a, b) => (getDateValue(b.createdAt)?.getTime() || 0) - (getDateValue(a.createdAt)?.getTime() || 0));

  const orders = ordersSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Order));
  orders.sort((a, b) => (getDateValue(b.createdAt)?.getTime() || 0) - (getDateValue(a.createdAt)?.getTime() || 0));

  return { students, products, orders };
}

export async function updateStudentRole(uid: string, role: UserRole): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), { role });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}
